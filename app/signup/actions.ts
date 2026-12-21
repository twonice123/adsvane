"use server";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/data";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export type AuthResult = { ok?: true; error?: string; exists?: true; confirm?: true; emailStep?: string };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : siteUrl();
}

// Create a business owner's login: email, then password. Like Instagram, they're signed in right away.
export async function createAccount(email: string, password: string, next = "/dashboard/new", names?: { firstName?: string; lastName?: string; preferredName?: string }): Promise<AuthResult> {
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  const p = String(password ?? "");
  if (!EMAIL.test(e)) return { error: "Enter a valid email address." };
  if (p.length < 8) return { error: "Use at least 8 characters for your password." };
  if (p.length > 72) return { error: "That password is too long. Use 72 characters or fewer." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: e,
    password: p,
    options: {
      data: {
        first_name: String(names?.firstName ?? "").trim().slice(0, 60) || undefined,
        last_name: String(names?.lastName ?? "").trim().slice(0, 60) || undefined,
        full_name: `${String(names?.firstName ?? "").trim()} ${String(names?.lastName ?? "").trim()}`.trim().slice(0, 120) || undefined,
        preferred_name: String(names?.preferredName ?? "").trim().slice(0, 120) || undefined,
      },
      emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next.startsWith("/") && !next.startsWith("//") ? next : "/")}`,
    },
  });
  if (error) {
    if (/already|registered|exists/i.test(error.message)) return { exists: true, error: "There's already an account with this email. Log in instead." };
    if (/weak|pwned|password/i.test(error.message)) return { error: "Please pick a stronger password." };
    if (error.status === 429) return { error: "Too many tries. Wait a minute and try again." };
    return { error: "We couldn't create your account. Please try again." };
  }
  // Their personal profile shows the Profile name they picked.
  const named = async () => {
    const n = String(names?.preferredName ?? names?.firstName ?? "").trim().slice(0, 60);
    if (n) await supabase.rpc("save_member_profile", { p_first_name: n, p_zip: null }).then(() => null, () => null);
    return { ok: true as const };
  };
  if (data.session) return named();
  // Email confirmation is switched on in Supabase: an existing email comes back with no identities.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
    return { exists: true, error: "There's already an account with this email. Log in instead." };
  const s = await supabase.auth.signInWithPassword({ email: e, password: p });
  if (!s.error) return named();
  return { confirm: true };
}

export async function logIn(email: string, password: string): Promise<AuthResult> {
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  const p = String(password ?? "");
  if (!EMAIL.test(e) || !p) return { error: "Enter your email and password." };
  const supabase = await createClient();
  const { data: signed, error } = await supabase.auth.signInWithPassword({ email: e, password: p });
  if (!error) {
    // 2-step verification by email: the password alone doesn't log in; we email a link to finish.
    const { data: sec } = await supabase.from("security_settings").select("email_2step").eq("user_id", signed.user.id).maybeSingle();
    if (!sec?.email_2step) return { ok: true };
    await supabase.auth.signOut({ scope: "local" });
    const { error: mailErr } = await supabase.auth.signInWithOtp({
      email: e,
      options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent("/")}` },
    });
    if (mailErr) return { error: mailErr.status === 429 ? "Too many tries. Wait a minute and try again." : "We couldn't send your login email. Please try again." };
    return { emailStep: `Almost done! We sent a login link to ${e}. Open it on this device to finish logging in.` };
  }
  if (/confirm/i.test(error.message)) return { confirm: true, error: "Please confirm your email first. Check your inbox for the link we sent." };
  if (error.status === 429) return { error: "Too many tries. Wait a minute and try again." };
  return { error: "Wrong email or password. If you used to sign in with an email link, tap “Email me a sign-in link” below." };
}
