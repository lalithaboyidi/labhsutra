import { supabase } from "./supabase";
import { secureRpc } from "./secureRpc";

export async function signUp(
  data: {
    fullName: string;
    shopName: string;
    phone: string;
    email: string;
    password: string;
  },
  emailRedirectTo?: string
) {
  const { data: result, error } = await supabase.auth.signUp({
    email: data.email.trim(),
    password: data.password,
    options: {
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
      data: {
        full_name: data.fullName.trim(),
        shop_name: data.shopName.trim(),
        phone: data.phone.trim(),
      },
    },
  });

  if (error) throw error;
  return result;
}

// Registration for an invited staff member.
// Deliberately does not send shop_name metadata.
export async function signUpStaff(
  data: {
    fullName: string;
    phone: string;
    email: string;
    password: string;
    invitationToken: string;
  }
) {
  const token = data.invitationToken.trim();

  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new Error("Invalid invitation link.");
  }

  const redirectUrl = new URL(
    "/accept-invitation",
    window.location.origin
  );

  redirectUrl.searchParams.set("token", token);

  const { data: result, error } = await supabase.auth.signUp({
    email: data.email.trim(),
    password: data.password,
    options: {
      emailRedirectTo: redirectUrl.toString(),
      data: {
        full_name: data.fullName.trim(),
        phone: data.phone.trim(),
      },
    },
  });

  if (error) throw error;
  return result;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(
  callback: (session: Awaited<ReturnType<typeof getCurrentSession>>) => void
) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
}

export async function acceptShopInvitation(token: string) {
  return secureRpc("accept_shop_invitation", {
    p_token: token.trim(),
  });
}
