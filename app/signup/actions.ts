"use server";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { emailReady } from "@/lib/email";
import { asSession, sendLoginCode } from "@/lib/login-code";
import { siteUrl } from "@/lib/data";
import { birthError } from "@/lib/birth";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export type AuthResult = { ok?: true; phoneError?: string; error?: string; exists?: true; confirm?: true; code?: true; wrong?: true };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : siteUrl();
}

// Create a business owner's login: email, then password. Like Instagram, they're signed in right away.
export async function createAccount(email: string, password: string, next = "/dashboard/new", names?: { firstName?: string; lastName?: string; preferredName?: string; phone?: string; birthDate?: string }): Promise<AuthResult> {
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  const p = String(password ?? "");
  if (!EMAIL.test(e)) return { error: "Enter a valid email address." };
  if (p.length < 8) return { error: "Use at least 8 characters for your password." };
  if (p.length > 72) return { error: "That password is too long. Use 72 characters or fewer." };
  // New accounts must give a date of birth, and be old enough.
  const dob = String(names?.birthDate ?? "");
  const badDob = birthError(dob);
  if (badDob) return { error: badDob };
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
    // Date of birth: private, saved once. If this fails they're asked again when they open their page.
    if (dob) await supabase.rpc("save_my_birth_date", { p_date: dob }).then(() => null, () => null);
    // Their own phone number goes to Personal details (Settings), where it is used to log in and for security.
    const raw = String(names?.phone ?? "").trim().slice(0, 30);
    const digits = raw.replace(/\D/g, "");
    if (raw && digits.length >= 7 && digits.length <= 15) {
      const { data: u } = await supabase.auth.getUser();
      if (u.user) {
        const now = new Date().toISOString();
        const { error: pe } = await supabase.from("security_settings").upsert({ user_id: u.user.id, phone: "+" + digits.replace(/^00/, ""), phone_updated_at: now, updated_at: now });
        if (pe) return { ok: true as const, phoneError: pe.code === "23505" ? "Your account is created, but this phone number is already linked to another account. You can add a different number in Settings → Profile details." : "Your account is created, but we couldn't save your phone number. You can add it in Settings → Profile details." };
      }
    }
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
  let e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  const p = String(password ?? "");
  const supabase = await createClient();
  // Sign in with a phone number: find the account's email (only when the password matches).
  if (e && !e.includes("@")) {
    if (!/^(\+|00)/.test(e)) return { error: "Include your country code, starting with + (e.g. +1 555 123 4567)." };
    const phone = "+" + e.replace(/\D/g, "").replace(/^00/, "");
    if (!p) return { error: "Enter your phone number and password." };
    const { data: found, error: lookErr } = await supabase.rpc("login_email_for_phone", { p_phone: phone, p_password: p });
    if (lookErr) return { error: /Too many/.test(lookErr.message) ? "Too many attempts. Try again later." : "We couldn't sign you in. Please try again." };
    if (!found) return { wrong: true, error: "Wrong password. Please try again." };
    e = String(found);
  }
  if (!EMAIL.test(e) || !p) return { error: "Enter your email or phone number and password." };
  const { data: signed, error } = await supabase.auth.signInWithPassword({ email: e, password: p });
  if (!error) {
    // 2-step verification by email: the password alone doesn't finish the login; we email a 6-digit code.
    const token = signed.session.access_token;
    const { data: sec } = await asSession(token).from("security_settings").select("email_2step").eq("user_id", signed.user.id).maybeSingle();
    if (!sec?.email_2step || !emailReady()) return { ok: true };
    const sent = await sendLoginCode(supabase, "login", token);
    if (sent.error) {
      await supabase.auth.signOut({ scope: "local" });
      return { error: sent.error };
    }
    return { ok: true, code: true };
  }
  if (/confirm/i.test(error.message)) return { confirm: true, error: "Please confirm your email first. Check your inbox for the link we sent." };
  if (error.status === 429) return { error: "Too many tries. Wait a minute and try again." };
  return { wrong: true, error: "Wrong email or password. If you used to sign in with an email link, tap “Email me a sign-in link” below." };
}
