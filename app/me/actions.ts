"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET, focusText, parseFocus } from "@/lib/data";
import { getMe } from "@/lib/auth";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function me() {
  const supabase = await createClient();
  const user = await getMe(supabase);
  return { supabase, user };
}

// Their posts show their current picture and name.
async function syncPage(supabase: Awaited<ReturnType<typeof createClient>>, uid: string, v: Record<string, string | null>) {
  await supabase.from("businesses").update(v).eq("owner_id", uid).eq("personal", true);
}

function done(uid: string) {
  revalidatePath("/me");
  revalidatePath(`/u/${uid}`);
}

// Our own stored file for this member, or null for anything else.
function ownPath(url: string | null | undefined, uid: string) {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return null;
  const path = decodeURIComponent(url.slice(i + marker.length));
  return path.startsWith(`members/${uid}/`) ? path : null;
}

// New profile picture for a personal account, framed in the circle.
export async function saveMemberPic(fd: FormData): Promise<{ error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Please pick a photo." };
  const ext = TYPES[file.type];
  if (!ext) return { error: "Please use a JPG, PNG or WebP photo." };
  if (file.size > 5 * 1024 * 1024) return { error: "That photo is too big. Please pick one under 5 MB." };
  const path = `members/${user.id}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, await file.arrayBuffer(), { contentType: file.type, cacheControl: "31536000" });
  if (upErr) return { error: "Couldn't upload the picture. Please try again." };
  const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  const f = parseFocus(String(fd.get("focus") || ""));
  const { data: old } = await supabase.from("member_profiles").select("avatar_url").eq("user_id", user.id).maybeSingle();
  const { error } = await supabase.from("member_profiles").upsert({ user_id: user.id, avatar_url: url, avatar_focus: f ? focusText(f) : null, updated_at: new Date().toISOString() });
  if (error) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    return { error: "Couldn't save the picture. Please try again." };
  }
  const prev = ownPath(old?.avatar_url, user.id);
  if (prev) await supabase.storage.from(PHOTO_BUCKET).remove([prev]);
  await syncPage(supabase, user.id, { logo_url: url, logo_focus: f ? focusText(f) : null });
  done(user.id);
  return {};
}

export async function removeMemberPic(): Promise<void> {
  const { supabase, user } = await me();
  if (!user) return;
  const { data: old } = await supabase.from("member_profiles").select("avatar_url").eq("user_id", user.id).maybeSingle();
  await supabase.from("member_profiles").update({ avatar_url: null, avatar_focus: null, updated_at: new Date().toISOString() }).eq("user_id", user.id);
  await syncPage(supabase, user.id, { logo_url: null, logo_focus: null });
  const prev = ownPath(old?.avatar_url, user.id);
  if (prev) await supabase.storage.from(PHOTO_BUCKET).remove([prev]);
  done(user.id);
}

export type MemberState = { ok?: boolean; error?: string };

// Edit profile for a personal account: profile name and bio only.
export async function saveMemberInfo(_prev: MemberState, fd: FormData): Promise<MemberState> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  const bio = String(fd.get("bio") ?? "").trim().slice(0, 2000) || null;
  if (!name) return { error: "Enter your profile name." };
  const { error: ne } = await supabase.rpc("save_member_profile", { p_first_name: name, p_zip: null });
  if (ne) return { error: "Couldn't save your name. Please try again." };
  const { error } = await supabase.from("member_profiles").upsert({ user_id: user.id, bio, updated_at: new Date().toISOString() });
  if (error) return { error: "Couldn't save your bio. Please try again." };
  await syncPage(supabase, user.id, { name });
  done(user.id);
  return { ok: true };
}
