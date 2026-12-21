"use server";
import { createClient } from "@/lib/supabase/server";
import { checkLoginCode, sendLoginCode } from "@/lib/login-code";

const MSG = {
  wrong: "That code isn't right. Check the newest email and try again.",
  expired: "That code has expired. Tap Send a new code.",
  locked: "Too many wrong codes. Tap Send a new code.",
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
  return r.error ? { error: r.error } : { ok: `We sent a new code to ${r.to}.` };
}
