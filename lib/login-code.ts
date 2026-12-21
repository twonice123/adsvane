// Server only (uses Node crypto).
import { createHash, randomInt } from "crypto";
import { createClient as rawClient, type SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";

// Right after a password login, the new session isn't in the cookies yet: use its token directly.
export function asSession(accessToken: string): SupabaseClient {
  return rawClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function claimsOf(token: string) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { session_id?: string; email?: string };
  } catch {
    return {};
  }
}

async function sessionId(supabase: SupabaseClient, token?: string) {
  if (token) {
    const c = claimsOf(token);
    return { sid: String(c.session_id ?? ""), email: String(c.email ?? "") };
  }
  const { data } = await supabase.auth.getClaims().catch(() => ({ data: null }));
  return { sid: String(data?.claims?.session_id ?? ""), email: String(data?.claims?.email ?? "") };
}

const hash = (code: string, sid: string) => createHash("sha256").update(`${code}:${sid}`).digest("hex");

// Email a fresh 6-digit code for this login. purpose "setup" = turning on 2-step by email.
export async function sendLoginCode(supabase: SupabaseClient, purpose: "login" | "setup" = "login", token?: string): Promise<{ error?: string; to?: string }> {
  const { sid, email } = await sessionId(supabase, token);
  if (token) supabase = asSession(token);
  const to = email;
  if (!sid || !to) return { error: "Session expired. Please sign in again." };
  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const { data: started, error } = await supabase.rpc("start_login_code", { p_hash: hash(code, sid), p_purpose: purpose });
  if (error) return { error: "We couldn't send a code. Please try again." };
  if (started === false) return { error: "A code was just sent. Please wait 30 seconds before requesting another." };
  const ok = await sendEmail(
    to,
    `${code} is your Goozio code`,
    `<div style="font-family:Arial,sans-serif;font-size:16px;color:#0d0b12"><p>Your Goozio login code is:</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;color:#4c3a99">${code}</p><p>It works for 10 minutes. If you didn't try to log in, change your password right away.</p></div>`,
    `Your Goozio login code is ${code}. It works for 10 minutes. If you didn't try to log in, change your password right away.`
  );
  if (!ok) return { error: "We couldn't send the email. Please try again." };
  return { to };
}

export async function checkLoginCode(supabase: SupabaseClient, code: string): Promise<"ok" | "wrong" | "expired" | "locked" | "error"> {
  const { sid } = await sessionId(supabase);
  const c = String(code ?? "").replace(/\D/g, "");
  if (!sid || c.length !== 6) return "wrong";
  const { data, error } = await supabase.rpc("check_login_code", { p_hash: hash(c, sid) });
  if (error) return "error";
  return data as "ok" | "wrong" | "expired" | "locked";
}
