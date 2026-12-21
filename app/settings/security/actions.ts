"use server";
import { revalidatePath } from "next/cache";
import { emailReady } from "@/lib/email";
import { sendLoginCode } from "@/lib/login-code";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { siteUrl } from "@/lib/data";
import type { Role } from "@/lib/access";

// Phone numbers are stored as + and digits only, e.g. +15551234567.
function normPhone(p: string) {
  return "+" + p.replace(/\D/g, "").replace(/^00/, "");
}
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const KINDS = ["password", "2step_on", "2step_off"] as const;

async function me() {
  const supabase = await createClient();
  const user = await getMe(supabase);
  return { supabase, user };
}

async function saveSettings(row: Record<string, unknown>) {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const { error } = await supabase.from("security_settings").upsert({ user_id: user.id, ...row, updated_at: new Date().toISOString() });
  return error ? { error: error.code === "23505" ? "23505" : "Couldn't save. Please try again." } : {};
}

// Things the browser does itself (password, authenticator app) are noted in Security alerts.
export async function noteEvent(kind: (typeof KINDS)[number]) {
  if (!KINDS.includes(kind)) return;
  const { supabase, user } = await me();
  if (user) await supabase.from("security_events").insert({ user_id: user.id, kind });
}

export async function setMinors(on: boolean): Promise<{ error?: string }> {
  const r = await saveSettings({ allow_minors: !!on });
  revalidatePath("/settings/security");
  return r;
}

export async function savePhone(phone: string): Promise<{ error?: string; ok?: string }> {
  const p = String(phone ?? "").trim().slice(0, 30);
  const digits = p.replace(/\D/g, "");
  if (p && !/^(\+|00)/.test(p)) return { error: "Include your country code, starting with + (e.g. +1 555 123 4567)." };
  if (p && (digits.length < 7 || digits.length > 15 || !/^\+?[\d\s().-]+$/.test(p))) return { error: "Invalid phone number. Use international format with country code, e.g. +1 555 123 4567." };
  const r = await saveSettings({ phone: p ? normPhone(p) : null, phone_updated_at: new Date().toISOString() });
  if (r.error) return r.error.includes("23505") ? { error: "This phone number is already linked to another account." } : r;
  const { supabase, user } = await me();
  if (user) await supabase.from("security_events").insert({ user_id: user.id, kind: "phone" });
  revalidatePath("/settings", "layout");
  return { ok: p ? "Phone number saved." : "Phone number removed." };
}

// 2-step by email: turning it on first emails a 6-digit code, to be sure emails reach you.
export async function startEmailStep(): Promise<{ error?: string; ok?: string }> {
  if (!emailReady()) return { error: "Email verification is available once the email delivery service is configured." };
  const { supabase, user } = await me();
  if (!user?.email) return { error: "Session expired. Please sign in again." };
  const r = await sendLoginCode(supabase, "setup");
  return r.error ? { error: r.error } : { ok: `A 6-digit verification code was sent to ${r.to}.` };
}

export async function stopEmailStep(): Promise<{ error?: string }> {
  const r = await saveSettings({ email_2step: false });
  if (r.error) return r;
  const { supabase, user } = await me();
  if (user) await supabase.from("security_events").insert({ user_id: user.id, kind: "email2step_off" });
  revalidatePath("/settings/security", "layout");
  return {};
}

export async function removeDevices(id: string | null): Promise<{ error?: string; removed?: number }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  if (id && !/^[0-9a-f-]{36}$/i.test(id)) return { error: "Couldn't remove that device." };
  const { data, error } = await supabase.rpc("remove_my_devices", { p_id: id });
  if (error) return { error: "Couldn't remove that device. Please try again." };
  revalidatePath("/settings/security", "layout");
  return { removed: Number(data) || 0 };
}

// Trusted family and close friends.
export async function addTrusted(email: string, name: string, relation: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  if (!EMAIL.test(e)) return { error: "Enter their email address." };
  if (e === user.email.toLowerCase()) return { error: "You can't add your own email as a trusted contact." };
  if (relation !== "family" && relation !== "close_friend") return { error: "Pick family member or close friend." };
  const { count } = await supabase.from("trusted_contacts").select("id", { count: "exact", head: true }).eq("owner_id", user.id);
  if ((count || 0) >= 5) return { error: "Maximum of 5 trusted contacts reached." };
  const { error } = await supabase.from("trusted_contacts").insert({ owner_id: user.id, contact_email: e, contact_name: String(name ?? "").trim().slice(0, 60) || null, relation });
  if (error) return { error: error.code === "23505" ? "This contact is already on your list." : "Couldn't add them. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "trusted_added" });
  revalidatePath("/settings/security", "layout");
  return {};
}

export async function removeTrusted(id: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const { error } = await supabase.from("trusted_contacts").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return { error: "Couldn't remove them. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "trusted_removed" });
  revalidatePath("/settings/security", "layout");
  return {};
}

// Shared access: make an invite link for one email.
export async function inviteHelper(businessId: string, email: string, role: Role): Promise<{ error?: string; link?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  if (!EMAIL.test(e)) return { error: "Enter their email address." };
  if (e === user.email.toLowerCase()) return { error: "That's your own email. Enter the other person's email." };
  if (!["full", "posts", "ads", "view"].includes(role)) return { error: "Pick what they can do." };
  const { data: biz } = await supabase.from("businesses").select("id").eq("id", businessId).eq("owner_id", user.id).maybeSingle();
  if (!biz) return { error: "Only the owner can share this account." };
  const { data: open } = await supabase.from("account_access").select("id").eq("business_id", businessId).eq("invitee_email", e).neq("status", "revoked").limit(1);
  if (open?.length) return { error: "This person already has access or an invite. Remove it first to send a new one." };
  const { data, error } = await supabase.from("account_access").insert({ owner_id: user.id, business_id: businessId, invitee_email: e, role }).select("token").single();
  if (error || !data) return { error: "Couldn't make the link. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "access_given", detail: e });
  revalidatePath("/settings/security/shared");
  return { link: `${siteUrl()}/access/${data.token}` };
}

export async function removeHelper(id: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const { data, error } = await supabase.from("account_access").update({ status: "revoked" }).eq("id", id).eq("owner_id", user.id).select("invitee_email").maybeSingle();
  if (error || !data) return { error: "Couldn't remove them. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "access_removed", detail: data.invitee_email });
  revalidatePath("/settings/security/shared");
  return {};
}

export async function leaveAccount(id: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const { error } = await supabase.rpc("leave_access", { p_id: id });
  if (error) return { error: "Couldn't leave. Please try again." };
  revalidatePath("/settings/security/shared");
  return {};
}

export async function acceptInvite(token: string): Promise<{ error?: string; id?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please sign in first." };
  const { data, error } = await supabase.rpc("accept_access", { p_token: token });
  if (error) return { error: error.message && error.message.length < 80 ? error.message : "Couldn't accept. Please try again." };
  return { id: String(data) };
}
