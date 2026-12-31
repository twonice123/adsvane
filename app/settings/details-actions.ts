"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { okCategory } from "@/lib/data";

type R = { ok?: string; error?: string };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const BIZ_FIELDS = ["name", "category", "phone", "contact_email", "website"] as const;
export type BizField = (typeof BIZ_FIELDS)[number];

function webUrl(s: string) {
  if (!s) return null;
  const v = /^https?:\/\//i.test(s) ? s : "https://" + s;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

// Business details: one field at a time (the database checks the owner, or a helper with Full access).
export async function saveBizField(id: string, field: BizField, raw: string): Promise<R> {
  if (!BIZ_FIELDS.includes(field)) return { error: "This field can't be changed here." };
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) return { error: "Session expired. Please sign in again." };
  const v = String(raw ?? "").trim().slice(0, 300);
  let value: string | null = v || null;
  if (field === "name") {
    if (!v) return { error: "Enter your business name." };
    value = v.slice(0, 120);
  }
  if (field === "category" && !okCategory(v)) return { error: "Select a service type." };
  if (field === "phone" && v) {
    const d = v.replace(/\D/g, "");
    if (d.length < 7 || d.length > 15 || !/^\+?[\d\s().-]+$/.test(v)) return { error: "Invalid phone number. Include the country code, e.g. +1 555 123 4567." };
  }
  if (field === "contact_email" && v) {
    if (!EMAIL.test(v)) return { error: "Enter a valid email address." };
    value = v.toLowerCase();
  }
  if (field === "website" && v) {
    value = webUrl(v);
    if (!value) return { error: "Enter a valid website address." };
  }
  const { data, error } = await supabase.from("businesses").update({ [field]: value }).eq("id", id).select("id");
  if (error || !data?.length) return { error: "Couldn't save. Please try again." };
  revalidatePath("/settings/business");
  revalidatePath(`/dashboard/${id}`);
  revalidatePath("/b/[slug]", "page");
  return { ok: "Saved." };
}

// Account legacy: the person who can look after the account, and what should happen to it.
export async function saveLegacy(name: string, email: string, choice: string): Promise<R> {
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) return { error: "Session expired. Please sign in again." };
  const n = String(name ?? "").trim().slice(0, 80);
  const e = String(email ?? "").trim().toLowerCase().slice(0, 200);
  if (!n) return { error: "Enter the person's full name." };
  if (!EMAIL.test(e)) return { error: "Enter a valid email address." };
  if (e === user.email?.toLowerCase()) return { error: "Choose someone other than yourself." };
  if (choice !== "memorial" && choice !== "delete") return { error: "Choose what should happen to your account." };
  const { error } = await supabase.from("security_settings").upsert({ user_id: user.id, legacy_name: n, legacy_email: e, legacy_choice: choice, updated_at: new Date().toISOString() });
  if (error) return { error: "Couldn't save. Please try again." };
  revalidatePath("/settings/account", "layout");
  return { ok: "Your legacy contact was saved." };
}

export async function removeLegacy(): Promise<R> {
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) return { error: "Session expired. Please sign in again." };
  const { error } = await supabase.from("security_settings").upsert({ user_id: user.id, legacy_name: null, legacy_email: null, legacy_choice: null, updated_at: new Date().toISOString() });
  if (error) return { error: "Couldn't save. Please try again." };
  revalidatePath("/settings/account", "layout");
  return { ok: "Your legacy contact was removed." };
}
