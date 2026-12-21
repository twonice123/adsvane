import type { SupabaseClient } from "@supabase/supabase-js";

export type SecSettings = { email_2step: boolean; phone: string | null; phone_updated_at: string | null; allow_minors: boolean };
export type Device = { id: string; user_agent: string | null; created_at: string; last_active: string; method: string | null; current: boolean };

export async function loadSecurity(supabase: SupabaseClient, userId: string) {
  const [{ data: s }, { data: f }] = await Promise.all([
    supabase.from("security_settings").select("email_2step, phone, phone_updated_at, allow_minors").eq("user_id", userId).maybeSingle(),
    supabase.auth.mfa.listFactors(),
  ]);
  const settings: SecSettings = (s as SecSettings) || { email_2step: false, phone: null, phone_updated_at: null, allow_minors: false };
  const appOn = ((f?.totp || []) as { status: string }[]).some((x) => x.status === "verified");
  return { settings, appOn, twoStepOn: appOn || settings.email_2step };
}

export async function loadDevices(supabase: SupabaseClient): Promise<Device[]> {
  const { data } = await supabase.rpc("my_devices");
  return (data as Device[]) || [];
}

export const EVENT_TEXT: Record<string, string> = {
  password: "Password changed",
  email: "Sign-in email changed",
  "2step_on": "Authenticator app (2FA) enabled",
  "2step_off": "Authenticator app (2FA) disabled",
  email2step_on: "Email verification (2FA) enabled",
  email2step_off: "Email verification (2FA) disabled",
  device_removed: "Session revoked",
  devices_removed: "All other sessions signed out",
  phone: "Phone number updated",
  access_given: "Delegated access granted",
  access_removed: "Delegated access revoked",
  trusted_added: "Trusted contact added",
  trusted_removed: "Trusted contact removed",
};
