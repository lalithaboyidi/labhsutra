import { supabase } from "./supabase";

export async function secureRpc<T = unknown>(
  rpc: string,
  args: Record<string, unknown>
): Promise<T> {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  const token = sessionData.session?.access_token;

  if (!token) {
    throw new Error("Please sign in to continue.");
  }

  const { data, error } = await supabase.functions.invoke(
    "secure-rpc",
    {
      body: { rpc, args },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (error) {
    const response = (error as { context?: Response }).context;

    if (response instanceof Response) {
      let message = "Request could not be completed.";

      try {
        const body = await response.clone().json();
        if (typeof body?.error === "string") message = body.error;
      } catch {
        // Keep the fallback message.
      }

      const requestError = new Error(message) as Error & {
        status?: number;
      };

      requestError.status = response.status;
      throw requestError;
    }

    throw error;
  }

  if (data?.error) {
    const requestError = new Error(data.error) as Error & {
      status?: number;
    };

    requestError.status = data.status;
    throw requestError;
  }

  return data.data as T;
}
