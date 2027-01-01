import type { SupabaseClient } from "@supabase/supabase-js";
import { toPosts } from "./posts";
import type { Post } from "@/app/components/Gallery";

export type Tab = "reposts" | "saved" | "likes";
const TABLE: Record<Tab, string> = { reposts: "photo_reposts", saved: "photo_saves", likes: "photo_likes" };

// The photos someone reposted, saved or liked, newest first, as posts.
export async function memberPosts(supabase: SupabaseClient, who: string, tab: Tab, viewer: string | null): Promise<Post[]> {
  const { data: marks } = await supabase.from(TABLE[tab]).select("photo_id, created_at").eq("user_id", who).order("created_at", { ascending: false }).limit(300);
  const order = ((marks as { photo_id: string }[]) || []).map((m) => m.photo_id);
  if (!order.length) return [];
  const cols = "id, url, caption, post_text, hidden, business_id, post_id, position, view_count, poster_url, title, place, link_url, audience, allow_comments, allow_reposts, sound_id, sound_title, sound_pic, cover_x, cover_y";
  type R = { id: string; url: string; caption: string | null; post_text: string | null; business_id: string; post_id: string | null; position: number; view_count: number; poster_url: string | null };
  const { data: rows } = await supabase.from("business_photos").select(cols).in("id", order).eq("hidden", false);
  const leads = ((rows as R[]) || []).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // Bring in the other photos of each post so people can swipe through them.
  const postIds = [...new Set(leads.map((r) => r.post_id).filter(Boolean))] as string[];
  const { data: more } = postIds.length ? await supabase.from("business_photos").select(cols).in("post_id", postIds).eq("hidden", false) : { data: [] };
  const seen = new Set(leads.map((r) => r.id));
  const photos: R[] = [];
  for (const l of leads) {
    photos.push(l);
    for (const m of (more as R[]) || []) if (l.post_id && m.post_id === l.post_id && !seen.has(m.id)) {
      seen.add(m.id);
      photos.push(m);
    }
  }
  const bizIds = [...new Set(photos.map((p) => p.business_id))];
  const { data: bizRows } = bizIds.length
    ? await supabase.from("businesses").select("id, name, slug, logo_url").in("id", bizIds)
    : { data: [] };
  const biz = new Map(((bizRows as { id: string; name: string; slug: string; logo_url: string | null }[]) || []).map((b) => [b.id, b]));
  const known = photos.filter((p) => biz.has(p.business_id));
  return toPosts(supabase, known, viewer, (r) => {
    const b = biz.get(r.business_id!)!;
    return { name: b.name, slug: b.slug, logo_url: b.logo_url };
  });
}

export async function memberName(supabase: SupabaseClient, who: string) {
  const { data } = await supabase.rpc("member_name", { p_user: who });
  return (typeof data === "string" && data) || "Goozio member";
}

export type MemberProfile = { bio: string | null; avatar_url: string | null; avatar_focus: string | null };

// A personal account's picture and bio (no address, phone or contact: those are for business accounts).
export async function memberProfile(supabase: SupabaseClient, who: string): Promise<MemberProfile> {
  const { data } = await supabase.from("member_profiles").select("bio, avatar_url, avatar_focus").eq("user_id", who).maybeSingle();
  return (data as MemberProfile) || { bio: null, avatar_url: null, avatar_focus: null };
}

export type PersonalPage = { id: string; slug: string; name: string; logo_url: string | null };

// A personal account's own posting page (hidden businesses row), if it has one yet.
export async function personalPage(supabase: SupabaseClient, who: string): Promise<PersonalPage | null> {
  const { data } = await supabase.from("businesses").select("id, slug, name, logo_url").eq("owner_id", who).eq("personal", true).limit(1).maybeSingle();
  return (data as PersonalPage) || null;
}

// What a personal account posted, newest first.
export async function personalPosts(supabase: SupabaseClient, page: PersonalPage | null, viewer: string | null): Promise<Post[]> {
  if (!page) return [];
  const { data } = await supabase
    .from("business_photos")
    .select("id, url, caption, post_text, post_id, position, view_count, poster_url, title, place, link_url, audience, allow_comments, allow_reposts, sound_id, sound_title, sound_pic, cover_x, cover_y, business_id, hidden")
    .eq("business_id", page.id)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(1000);
  return toPosts(supabase, (data as Parameters<typeof toPosts>[1]) || [], viewer, () => ({ name: page.name, slug: page.slug, logo_url: page.logo_url }));
}

// The numbers on a personal profile: posts, likes their posts got, and other reactions (comments and reposts).
export function postStats(posts: Post[]) {
  const shown = posts.filter((p) => !p.hidden);
  return {
    posts: shown.length,
    likes: shown.reduce((n, p) => n + (p.likes || 0), 0),
    reactions: shown.reduce((n, p) => n + (p.comments || 0) + (p.reposts || 0), 0),
  };
}
