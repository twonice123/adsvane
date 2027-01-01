"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { birthFormatError, tooYoung, MIN_AGE } from "@/lib/birth";

// Support staff: after reviewing an appeal (ID photo), set the correct date of birth and turn the account back on.
export async function restoreAccount(uid: string, iso: string): Promise<{ ok?: true; error?: string }> {
  const bad = birthFormatError(String(iso ?? ""));
  if (bad) return { error: bad };
  if (tooYoung(iso)) return { error: `This date is under ${MIN_AGE}. The account stays disabled.` };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_restore_account", { p_user: uid, p_date: iso });
  if (error) return { error: /Not allowed/.test(error.message) ? "Only support staff can do this." : "Couldn't restore the account. Please try again." };
  revalidatePath(`/support/${uid}`);
  return { ok: true };
}
