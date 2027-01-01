"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { managed } from "@/lib/access";
import { PHOTO_BUCKET } from "@/lib/data";

async function own(businessId: string) {
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user || !/^[0-9a-f-]{36}$/i.test(businessId)) return { supabase, biz: null };
  const data = await managed<{ id: string; slug: string; owner_id: string }>(supabase, businessId, user.id, "posts", "id, slug");
  return { supabase, biz: data };
}

// Save a story the phone already uploaded to storage (folder = business id).
export async function addStory(businessId: string, path: string, poster: string): Promise<{ error?: string }> {
  const { supabase, biz } = await own(businessId);
  if (!biz) return { error: "Please sign in again." };
  const ok = (p: string, ext: RegExp) => p.startsWith(`${biz.id}/story-`) && ext.test(p) && !p.includes("..");
  const isVideo = /\.(mp4|mov|webm)$/.test(path);
  if (!ok(path, /\.(jpg|mp4|mov|webm)$/) || (poster && !ok(poster, /\.jpg$/))) return { error: "Couldn't add to your Quick. Please try again." };
  const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  const poster_url = poster ? supabase.storage.from(PHOTO_BUCKET).getPublicUrl(poster).data.publicUrl : null;
  const { error } = await supabase.from("stories").insert({ business_id: biz.id, path, url, poster_url, is_video: isVideo });
  if (error) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path, ...(poster ? [poster] : [])]);
    return { error: "Couldn't add to your Quick. Please try again." };
  }
  revalidatePath(`/dashboard/${biz.id}`);
  revalidatePath(`/b/${biz.slug}`);
  return {};
}

export async function deleteStory(businessId: string, storyId: string): Promise<{ error?: string }> {
  const { supabase, biz } = await own(businessId);
  if (!biz || !/^[0-9a-f-]{36}$/i.test(storyId)) return { error: "Couldn't delete it." };
  const { data: s } = await supabase.from("stories").select("path, poster_url").eq("id", storyId).eq("business_id", biz.id).maybeSingle();
  if (!s) return { error: "Couldn't delete it." };
  await supabase.from("stories").delete().eq("id", storyId).eq("business_id", biz.id);
  // A highlight still shows this story: keep its file.
  // So does a post the Quick was made from (Add to Quick), or another Quick of the same post.
  const [{ count: kept }, { count: post }, { count: twin }] = await Promise.all([
    supabase.from("highlight_items").select("id", { count: "exact", head: true }).eq("business_id", biz.id).eq("path", s.path),
    supabase.from("business_photos").select("id", { count: "exact", head: true }).eq("business_id", biz.id).eq("path", s.path),
    supabase.from("stories").select("id", { count: "exact", head: true }).eq("business_id", biz.id).eq("path", s.path),
  ]);
  if (kept || post || twin) {
    revalidatePath(`/dashboard/${biz.id}`);
    revalidatePath(`/b/${biz.slug}`);
    return {};
  }
  const poster = s.poster_url ? decodeURIComponent(s.poster_url.split(`/${PHOTO_BUCKET}/`)[1] || "") : "";
  await supabase.storage.from(PHOTO_BUCKET).remove([s.path, ...(poster ? [poster] : [])]);
  revalidatePath(`/dashboard/${biz.id}`);
  revalidatePath(`/b/${biz.slug}`);
  return {};
}
