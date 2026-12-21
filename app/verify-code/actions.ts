"use server";
import { createClient } from "@/lib/supabase/server";
import { checkLoginCode, sendLoginCode } from "@/lib/login-code";

const MSG = {
  wrong: "Invalid verification code. Check your latest email and try again.",
  expired: "Verification code expired. Select Resend code.",
  locked: "Too many failed attempts. Select Resend code.",
  error: "We couldn't check the code. Please try again.",
};

export async function verifyCode(code: string): Promise<{ ok?: true; error?: string }> {
  const supabase = await createClient();
  const r = await checkLoginCode(supabase, code);
  return r === "ok" ? { ok: true } : { error: MSG[r] };
}

export async function resendCode(purpose: "login" | "setup" = "login"): Promise<{ ok?: string; error?: string }> {
  const supabase = await createClient();
  const r = await sendLoginCode(supabase, purpose);
  return r.error ? { error: r.error } : { ok: `A new verification code was sent to ${r.to}.` };
}
