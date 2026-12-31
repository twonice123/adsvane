"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";

export type Match = { user_id: string; name: string; slug: string; logo_url: string | null; personal: boolean };

async function me() {
  const supabase = await createClient();
  const user = await getMe(supabase);
  return { supabase, user };
}

export async function setSuggest(on: boolean): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const { error } = await supabase.from("security_settings").upsert({ user_id: user.id, suggest_contacts: !!on, updated_at: new Date().toISOString() });
  revalidatePath("/settings/contacts");
  return error ? { error: "Couldn't save. Please try again." } : {};
}

// Hashes only (see the migration); the phone's names and numbers never leave the device.
export async function saveContacts(hashes: string[]): Promise<{ error?: string; count?: number; matches?: Match[] }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const list = [...new Set((hashes || []).filter((h) => /^[0-9a-f]{64}$/.test(h)))].slice(0, 5000);
  if (list.length) {
    const { error } = await supabase.from("synced_contacts").upsert(list.map((h) => ({ user_id: user.id, h })), { onConflict: "user_id,h", ignoreDuplicates: true });
    if (error) return { error: "Couldn't add your contacts. Please try again." };
  }
  const [{ count }, { data }] = await Promise.all([
    supabase.from("synced_contacts").select("h", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.rpc("contact_matches"),
  ]);
  revalidatePath("/settings/contacts");
  return { count: count ?? list.length, matches: (data as Match[]) || [] };
}

export async function removeContacts(): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Session expired. Please sign in again." };
  const { error } = await supabase.from("synced_contacts").delete().eq("user_id", user.id);
  revalidatePath("/settings/contacts");
  return error ? { error: "Couldn't remove your contacts. Please try again." } : {};
}
