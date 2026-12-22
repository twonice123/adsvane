"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";

// Reporting a post, video or shared sound (copyright, trademark or another problem),
// and support staff deciding what happens to it.

const UUID = /^[0-9a-f-]{36}$/i;
export type ReportReason = "copyright" | "trademark" | "other";
export type ReportInput = {
  photoId?: string;
  soundId?: string;
  label?: string;
  reason: ReportReason;
  relation?: "owner" | "agent";
  original?: string;
  originalLink?: string;
  details?: string;
  fullName?: string;
  email?: string;
  sworn?: boolean;
};

const cut = (s: string | undefined, n: number) => (s || "").trim().slice(0, n) || null;

export async function reportContent(r: ReportInput): Promise<{ login?: true; error?: string }> {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) return { login: true };
  if (!(r.photoId && UUID.test(r.photoId)) && !(r.soundId && UUID.test(r.soundId))) return { error: "Something went wrong. Please try again." };
  if (!["copyright", "trademark", "other"].includes(r.reason)) return { error: "Select a reason." };
  const legal = r.reason !== "other";
  const link = cut(r.originalLink, 500);
  if (legal) {
    if (!r.relation) return { error: "Select whether you are the rights owner or authorized to act for them." };
    if (!cut(r.original, 1000) || (r.original || "").trim().length < 3) return { error: "Describe the original work." };
    if (link && !/^https?:\/\//i.test(link)) return { error: "Enter a full link that starts with https://" };
    if ((r.fullName || "").trim().length < 2) return { error: "Enter your full legal name as your signature." };
    if (!r.sworn) return { error: "Confirm both statements to submit the report." };
  } else if (!cut(r.details, 2000)) return { error: "Describe the problem." };

  const { error } = await supabase.from("content_reports").insert({
    reporter: me.id,
    photo_id: r.photoId || null,
    sound_id: r.soundId || null,
    label: cut(r.label, 200),
    reason: r.reason,
    relation: legal ? r.relation : null,
    original: legal ? cut(r.original, 1000) : null,
    original_link: legal ? link : null,
    details: cut(r.details, 2000),
    full_name: legal ? cut(r.fullName, 120) : null,
    contact_email: cut(r.email || me.email || "", 254),
    sworn: legal && !!r.sworn,
  });
  if (error) return { error: "Couldn't send the report. Please try again." };
  return {};
}

export async function handleReport(id: string, action: "remove" | "keep" | "restore"): Promise<{ error?: string }> {
  if (!UUID.test(id) || !["remove", "keep", "restore"].includes(action)) return { error: "Something went wrong." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("handle_report", { p_report: id, p_action: action });
  if (error) return { error: "Couldn't save that. Please try again." };
  revalidatePath("/support/reports");
  return {};
}
