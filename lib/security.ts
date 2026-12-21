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
  password: "Your password was changed",
  email: "Your login email was changed",
  "2step_on": "2-step verification with an authenticator app was turned on",
  "2step_off": "2-step verification with an authenticator app was turned off",
  email2step_on: "2-step verification by email was turned on",
  email2step_off: "2-step verification by email was turned off",
  device_removed: "A device was removed from your account",
  devices_removed: "You logged out of all other devices",
  phone: "Your phone number was updated",
  access_given: "You invited someone to help manage your account",
  access_removed: "You removed someone's access to your account",
  trusted_added: "You added a trusted family member or friend",
  trusted_removed: "You removed a trusted family member or friend",
};
