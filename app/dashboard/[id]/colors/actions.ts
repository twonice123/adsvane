"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { managed } from "@/lib/access";
import { cleanTheme } from "@/lib/theme";

// Saves the page colors (null = back to the Goozio look).
export async function saveTheme(id: string, raw: unknown): Promise<{ error?: string; ok?: boolean }> {
  const supabase = await createClient();
  const user = await getMe(supabase);
  const biz = await managed<{ owner_id: string; slug: string }>(supabase, id, user?.id, "full", "id, slug, owner_id");
  if (!biz) return { error: "You can't change this page." };
  const theme = cleanTheme(raw);
  const { error } = await supabase.from("businesses").update({ theme }).eq("id", id);
  if (error) return { error: "Couldn't save. Please try again." };
  revalidatePath(`/dashboard/${id}`);
  revalidatePath(`/b/${biz.slug}`);
  return { ok: true };
}
