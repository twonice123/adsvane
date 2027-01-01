"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { birthFormatError, dbBirthError } from "@/lib/birth";

// Save your date of birth (only once; it's private and only you can see it).
// Under the minimum age (18): the account is disabled right away (disabled: true).
export async function saveBirthDate(iso: string): Promise<{ ok?: true; disabled?: true; error?: string }> {
  const bad = birthFormatError(String(iso ?? ""));
  if (bad) return { error: bad };
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) return { error: "Session expired. Please sign in again." };
  const { data: oldEnough, error } = await supabase.rpc("save_my_birth_date", { p_date: iso });
  if (error) return { error: dbBirthError(error.message) };
  revalidatePath("/settings/profile");
  if (oldEnough === false) return { disabled: true };
  (await cookies()).set("gz_dob", user.id, { path: "/", maxAge: 60 * 60 * 12, sameSite: "lax", httpOnly: true, secure: true });
  return { ok: true };
}
