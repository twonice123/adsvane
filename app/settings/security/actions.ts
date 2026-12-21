"use server";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { siteUrl } from "@/lib/data";
import type { Role } from "@/lib/access";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const KINDS = ["password", "2step_on", "2step_off"] as const;

async function me() {
  const supabase = await createClient();
  const user = await getMe(supabase);
  return { supabase, user };
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : siteUrl();
}

async function saveSettings(row: Record<string, unknown>) {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const { error } = await supabase.from("security_settings").upsert({ user_id: user.id, ...row, updated_at: new Date().toISOString() });
  return error ? { error: "Couldn't save. Please try again." } : {};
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
  if (p && (digits.length < 7 || digits.length > 15 || !/^\+?[\d\s().-]+$/.test(p))) return { error: "That phone number doesn't look right. Include your country code, like +1 555 123 4567." };
  const r = await saveSettings({ phone: p ? (p.startsWith("+") ? "+" : "") + digits : null, phone_updated_at: new Date().toISOString() });
  if (r.error) return r;
  const { supabase, user } = await me();
  if (user) await supabase.from("security_events").insert({ user_id: user.id, kind: "phone" });
  revalidatePath("/settings/security", "layout");
  return { ok: p ? "Phone number saved." : "Phone number removed." };
}

// Email check at login: turning it on first sends a link, to be sure emails reach you.
export async function startEmailStep(): Promise<{ error?: string; ok?: string }> {
  const { supabase, user } = await me();
  if (!user?.email) return { error: "Please log in again." };
  const key = crypto.randomUUID();
  (await cookies()).set("gz_e2s", key, { maxAge: 3600, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  const next = `/settings/security/two-step?confirm=${key}`;
  const { error } = await supabase.auth.signInWithOtp({
    email: user.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.status === 429 ? "Too many tries. Wait a minute and try again." : "We couldn't send the email. Please try again." };
  return { ok: `We sent a link to ${user.email}. Open it on this device to finish turning this on.` };
}

export async function confirmEmailStep(key: string): Promise<boolean> {
  const c = await cookies();
  if (!key || c.get("gz_e2s")?.value !== key) return false;
  const r = await saveSettings({ email_2step: true });
  if (r.error) return false;
  c.delete("gz_e2s");
  const { supabase, user } = await me();
  if (user) await supabase.from("security_events").insert({ user_id: user.id, kind: "email2step_on" });
  return true;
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
  if (!user) return { error: "Please log in again." };
  if (id && !/^[0-9a-f-]{36}$/i.test(id)) return { error: "Couldn't remove that device." };
  const { data, error } = await supabase.rpc("remove_my_devices", { p_id: id });
  if (error) return { error: "Couldn't remove that device. Please try again." };
  revalidatePath("/settings/security", "layout");
  return { removed: Number(data) || 0 };
}

// Trusted family and close friends.
export async function addTrusted(email: string, name: string, relation: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  if (!EMAIL.test(e)) return { error: "Enter their email address." };
  if (e === user.email.toLowerCase()) return { error: "Pick someone else. You can't vouch for yourself." };
  if (relation !== "family" && relation !== "close_friend") return { error: "Pick family member or close friend." };
  const { count } = await supabase.from("trusted_contacts").select("id", { count: "exact", head: true }).eq("owner_id", user.id);
  if ((count || 0) >= 5) return { error: "You can add up to 5 people." };
  const { error } = await supabase.from("trusted_contacts").insert({ owner_id: user.id, contact_email: e, contact_name: String(name ?? "").trim().slice(0, 60) || null, relation });
  if (error) return { error: error.code === "23505" ? "This person is already on your list." : "Couldn't add them. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "trusted_added" });
  revalidatePath("/settings/security", "layout");
  return {};
}

export async function removeTrusted(id: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const { error } = await supabase.from("trusted_contacts").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return { error: "Couldn't remove them. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "trusted_removed" });
  revalidatePath("/settings/security", "layout");
  return {};
}

// Shared access: make an invite link for one email.
export async function inviteHelper(businessId: string, email: string, role: Role): Promise<{ error?: string; link?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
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
  if (!user) return { error: "Please log in again." };
  const { data, error } = await supabase.from("account_access").update({ status: "revoked" }).eq("id", id).eq("owner_id", user.id).select("invitee_email").maybeSingle();
  if (error || !data) return { error: "Couldn't remove them. Please try again." };
  await supabase.from("security_events").insert({ user_id: user.id, kind: "access_removed", detail: data.invitee_email });
  revalidatePath("/settings/security/shared");
  return {};
}

export async function leaveAccount(id: string): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const { error } = await supabase.rpc("leave_access", { p_id: id });
  if (error) return { error: "Couldn't leave. Please try again." };
  revalidatePath("/settings/security/shared");
  return {};
}

export async function acceptInvite(token: string): Promise<{ error?: string; id?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in first." };
  const { data, error } = await supabase.rpc("accept_access", { p_token: token });
  if (error) return { error: error.message && error.message.length < 80 ? error.message : "Couldn't accept. Please try again." };
  return { id: String(data) };
}
