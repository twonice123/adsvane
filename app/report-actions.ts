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
  /** Settings > Report a problem: the shared link of the post or clip */
  postLink?: string;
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

export async function reportContent(r: ReportInput): Promise<{ login?: true; error?: string; number?: string }> {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) return { login: true };
  if (r.postLink !== undefined) {
    const id = (r.postLink.match(/[?&]photo=([0-9a-f-]{36})/i) || r.postLink.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i) || [])[1];
    const { data: post } = id ? await supabase.from("business_photos").select("id, title, post_text, caption").eq("id", id).maybeSingle() : { data: null };
    if (!post) return { error: "We couldn't find that post. On the post or clip, tap Share, then Copy link, and paste the link here." };
    r = { ...r, photoId: post.id, label: (post.title || post.post_text || post.caption || "Reported post").slice(0, 200) };
  }
  if (!(r.photoId && UUID.test(r.photoId)) && !(r.soundId && UUID.test(r.soundId))) return { error: "Something went wrong. Please try again." };
  if (!["copyright", "trademark", "other"].includes(r.reason)) return { error: "Select a reason." };
  const legal = r.reason !== "other";
  const link = cut(r.originalLink, 500);
  if (legal) {
    if (!r.relation) return { error: "Select whether you are the rights owner or authorized to act for them." };
    if (!cut(r.original, 1000) || (r.original || "").trim().length < 3) return { error: "Describe the original work." };
    if (r.reason === "copyright" && !link) return { error: "Paste the link to your original." };
    if (link && !/^https?:\/\//i.test(link)) return { error: "Enter a full link that starts with https://" };
    if ((r.fullName || "").trim().length < 2) return { error: "Enter your full legal name as your signature." };
    if (!r.sworn) return { error: "Confirm both statements to submit the report." };
  } else if (!cut(r.details, 2000)) return { error: "Describe the problem." };

  const { data: row, error } = await supabase.from("content_reports").insert({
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
  }).select("ref").single();
  if (error) return { error: "Couldn't send the report. Please try again." };
  return { number: row?.ref ? `GZ-${String(row.ref).padStart(6, "0")}` : undefined };
}

export async function handleReport(id: string, action: "remove" | "keep" | "restore" | "reopen"): Promise<{ error?: string }> {
  if (!UUID.test(id) || !["remove", "keep", "restore", "reopen"].includes(action)) return { error: "Something went wrong." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("handle_report", { p_report: id, p_action: action });
  if (error) return { error: "Couldn't save that. Please try again." };
  revalidatePath("/support/reports");
  return {};
}
