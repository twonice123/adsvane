"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { managed } from "@/lib/access";
import { PHOTO_BUCKET } from "@/lib/data";
import type { Story } from "@/lib/stories";

const UUID = /^[0-9a-f-]{36}$/i;
// Something to put in a highlight: one of your stories, or a file the phone just uploaded.
export type HlPick = { storyId: string } | { path: string; poster: string };

async function own(businessId: string) {
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user || !UUID.test(businessId)) return { supabase, biz: null };
  const biz = await managed<{ id: string; slug: string; owner_id: string }>(supabase, businessId, user.id, "posts", "id, slug");
  return { supabase, biz };
}

function refresh(biz: { id: string; slug: string }) {
  revalidatePath(`/dashboard/${biz.id}`);
  revalidatePath(`/b/${biz.slug}`);
}

const cleanTitle = (t: string) => t.replace(/\s+/g, " ").trim().slice(0, 20);
const pathOf = (url: string | null) => (url ? decodeURIComponent(url.split(`/${PHOTO_BUCKET}/`)[1] || "") : "");

// All your stories, newest first, including ones older than 24 hours (your story archive).
export async function storyArchive(businessId: string): Promise<Story[]> {
  const { supabase, biz } = await own(businessId);
  if (!biz) return [];
  const { data } = await supabase.from("stories").select("id, url, poster_url, is_video, created_at").eq("business_id", biz.id).order("created_at", { ascending: false }).limit(300);
  return (data as Story[]) || [];
}

async function rows(supabase: Awaited<ReturnType<typeof createClient>>, biz: { id: string }, highlightId: string, picks: HlPick[], from: number) {
  const ids = picks.flatMap((p) => ("storyId" in p && UUID.test(p.storyId) ? [p.storyId] : []));
  const { data: st } = ids.length
    ? await supabase.from("stories").select("id, path, url, poster_url, is_video").eq("business_id", biz.id).in("id", ids)
    : { data: [] as { id: string; path: string; url: string; poster_url: string | null; is_video: boolean }[] };
  const byId = new Map((st || []).map((s) => [s.id, s]));
  const pub = (p: string) => supabase.storage.from(PHOTO_BUCKET).getPublicUrl(p).data.publicUrl;
  const ok = (p: string, ext: RegExp) => p.startsWith(`${biz.id}/hl-`) && ext.test(p) && !p.includes("..");
  const out = [];
  for (const p of picks) {
    if ("storyId" in p) {
      const s = byId.get(p.storyId);
      if (s) out.push({ story_id: s.id, path: s.path, url: s.url, poster_url: s.poster_url, is_video: s.is_video });
    } else if (ok(p.path, /\.(jpg|mp4|mov|webm)$/) && (!p.poster || ok(p.poster, /\.jpg$/))) {
      out.push({ story_id: null, path: p.path, url: pub(p.path), poster_url: p.poster ? pub(p.poster) : null, is_video: /\.(mp4|mov|webm)$/.test(p.path) });
    }
  }
  return out.slice(0, 100).map((r, i) => ({ ...r, highlight_id: highlightId, business_id: biz.id, position: from + i }));
}

export async function createHighlight(businessId: string, title: string, picks: HlPick[]): Promise<{ error?: string; id?: string }> {
  const { supabase, biz } = await own(businessId);
  if (!biz) return { error: "Please sign in again." };
  const name = cleanTitle(title) || "Highlights";
  if (!picks.length) return { error: "Pick at least one photo or video." };
  const { count } = await supabase.from("highlights").select("id", { count: "exact", head: true }).eq("business_id", biz.id);
  const { data: hl, error } = await supabase.from("highlights").insert({ business_id: biz.id, title: name, position: count || 0 }).select("id").single();
  if (error || !hl) return { error: "Couldn't save the highlight. Please try again." };
  const items = await rows(supabase, biz, hl.id, picks, 0);
  const { error: e2 } = items.length ? await supabase.from("highlight_items").insert(items) : { error: { message: "none" } };
  if (e2) {
    await supabase.from("highlights").delete().eq("id", hl.id);
    return { error: "Couldn't save the highlight. Please try again." };
  }
  await supabase.from("highlights").update({ cover_url: items[0].poster_url || items[0].url }).eq("id", hl.id);
  refresh(biz);
  return { id: hl.id };
}

export async function addToHighlight(businessId: string, highlightId: string, picks: HlPick[]): Promise<{ error?: string }> {
  const { supabase, biz } = await own(businessId);
  if (!biz || !UUID.test(highlightId)) return { error: "Please sign in again." };
  const { count } = await supabase.from("highlight_items").select("id", { count: "exact", head: true }).eq("highlight_id", highlightId);
  const items = await rows(supabase, biz, highlightId, picks, count || 0);
  if (!items.length) return { error: "Pick at least one photo or video." };
  const { error } = await supabase.from("highlight_items").insert(items);
  if (error) return { error: "Couldn't add it. Please try again." };
  refresh(biz);
  return {};
}

export async function renameHighlight(businessId: string, highlightId: string, title: string): Promise<{ error?: string }> {
  const { supabase, biz } = await own(businessId);
  const name = cleanTitle(title);
  if (!biz || !UUID.test(highlightId) || !name) return { error: "Please type a name." };
  const { error } = await supabase.from("highlights").update({ title: name }).eq("id", highlightId).eq("business_id", biz.id);
  if (error) return { error: "Couldn't rename it. Please try again." };
  refresh(biz);
  return {};
}

// Remove files that only a highlight used (story files stay with the story).
async function dropFiles(supabase: Awaited<ReturnType<typeof createClient>>, bizId: string, gone: { path: string; poster_url: string | null; story_id: string | null }[]) {
  const paths: string[] = [];
  for (const g of gone) {
    if (g.story_id || !g.path.startsWith(`${bizId}/hl-`)) continue;
    const { count } = await supabase.from("highlight_items").select("id", { count: "exact", head: true }).eq("business_id", bizId).eq("path", g.path);
    if (!count) paths.push(g.path, ...(g.poster_url ? [pathOf(g.poster_url)] : []));
  }
  if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths.filter(Boolean));
}

export async function removeHighlightItem(businessId: string, itemId: string): Promise<{ error?: string }> {
  const { supabase, biz } = await own(businessId);
  if (!biz || !UUID.test(itemId)) return { error: "Couldn't remove it." };
  const { data: it } = await supabase.from("highlight_items").select("highlight_id, path, poster_url, story_id").eq("id", itemId).eq("business_id", biz.id).maybeSingle();
  if (!it) return { error: "Couldn't remove it." };
  await supabase.from("highlight_items").delete().eq("id", itemId);
  const { data: left } = await supabase.from("highlight_items").select("url, poster_url").eq("highlight_id", it.highlight_id).order("position").order("created_at").limit(1);
  if (!left?.length) await supabase.from("highlights").delete().eq("id", it.highlight_id);
  else await supabase.from("highlights").update({ cover_url: left[0].poster_url || left[0].url }).eq("id", it.highlight_id);
  await dropFiles(supabase, biz.id, [it]);
  refresh(biz);
  return {};
}

export async function deleteHighlight(businessId: string, highlightId: string): Promise<{ error?: string }> {
  const { supabase, biz } = await own(businessId);
  if (!biz || !UUID.test(highlightId)) return { error: "Couldn't delete it." };
  const { data: items } = await supabase.from("highlight_items").select("path, poster_url, story_id").eq("highlight_id", highlightId).eq("business_id", biz.id);
  const { error } = await supabase.from("highlights").delete().eq("id", highlightId).eq("business_id", biz.id);
  if (error) return { error: "Couldn't delete it." };
  await dropFiles(supabase, biz.id, items || []);
  refresh(biz);
  return {};
}
