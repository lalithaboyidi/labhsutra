import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const allowedOrigins = new Set([
  "https://labhsutra.vercel.app",
  "http://localhost:5173",
]);

const rpcLimits: Record<string, { limit: number; window: number }> = {
  create_product: { limit: 20, window: 60 },
  record_inventory_movement: { limit: 30, window: 60 },
  record_ledger_transaction: { limit: 30, window: 60 },
  create_shop_invitation: { limit: 5, window: 60 },
  accept_shop_invitation: { limit: 5, window: 60 },
  create_bill: { limit: 30, window: 60 },
};

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";

  const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };

  if (allowedOrigins.has(origin)) {
    corsHeaders["Access-Control-Allow-Origin"] = origin;
  }

  const respond = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed" });
  }

  if (origin && !allowedOrigins.has(origin)) {
    return respond(403, { error: "Origin not allowed" });
  }

  try {
    const contentLength = Number(req.headers.get("content-length") ?? "0");

    if (contentLength > 50000) {
      return respond(413, { error: "Request too large" });
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respond(401, { error: "Authentication required" });
    }

    const body = await req.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.rpc !== "string" ||
      !body.args ||
      typeof body.args !== "object" ||
      Array.isArray(body.args)
    ) {
      return respond(400, { error: "Invalid request" });
    }

    const config = rpcLimits[body.rpc];

    if (!config) {
      return respond(400, { error: "Unsupported operation" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return respond(500, { error: "Server configuration error" });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: userResult, error: authError } =
      await userClient.auth.getUser();

    if (authError || !userResult.user) {
      return respond(401, { error: "Invalid or expired session" });
    }

    const { data: allowed, error: rateError } = await adminClient.rpc(
      "consume_api_rate_limit",
      {
        p_user_id: userResult.user.id,
        p_action: body.rpc,
        p_limit: config.limit,
        p_window_seconds: config.window,
      },
    );

    if (rateError) {
      console.error("Rate-limit check failed:", rateError.code);
      return respond(500, { error: "Request could not be processed" });
    }

    if (allowed !== true) {
      return respond(429, {
        error: "Too many requests. Please try again shortly.",
      });
    }

    const { data, error } = await userClient.rpc(body.rpc, body.args);

    if (error) {
      if (error.code === "42501") {
        return respond(403, { error: "You do not have permission for this action" });
      }

      console.error("Business RPC failed:", error.code);
      return respond(400, { error: "Operation could not be completed" });
    }

    return respond(200, { data });
  } catch {
    return respond(400, { error: "Invalid request" });
  }
});
