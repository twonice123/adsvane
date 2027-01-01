import type { SupabaseClient } from "@supabase/supabase-js";
import type { Post } from "@/app/components/Gallery";

type Row = {
  id: string;
  url: string;
  caption: string | null;
  post_text?: string | null;
  hidden?: boolean;
  business_id?: string;
  post_id?: string | null;
  position?: number | null;
  view_count?: number | null;
  poster_url?: string | null;
  title?: string | null;
  place?: string | null;
  link_url?: string | null;
  audience?: string | null;
  allow_comments?: boolean | null;
  allow_reposts?: boolean | null;
  sound_id?: string | null;
  sound_title?: string | null;
  sound_pic?: string | null;
  cover_x?: number | null;
  cover_y?: number | null;
};

export const isVideo = (url: string) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(url);

// Photos posted together share a post_id; show them as one post, first photo in front.
export function group<T extends Row>(rows: T[]): (T & { pics: string[]; posters: (string | null)[] })[] {
  const order: string[] = [];
  const by = new Map<string, T[]>();
  for (const r of rows) {
    const k = r.post_id || r.id;
    if (!by.has(k)) {
      by.set(k, []);
      order.push(k);
    }
    by.get(k)!.push(r);
  }
  return order.map((k) => {
    const g = by.get(k)!.sort((a, b) => (a.position || 0) - (b.position || 0));
    return { ...g[0], pics: g.map((x) => x.url), posters: g.map((x) => x.poster_url || null) };
  });
}
type Biz = Post["biz"];

// Turn photo rows into posts with like / repost counts and what this visitor has done.
export async function toPosts(supabase: SupabaseClient, photos: Row[], userId: string | null, bizFor: (r: Row) => Biz): Promise<Post[]> {
  const rows = group(photos);
  const ids = rows.map((r) => r.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const none = Promise.resolve({ data: [] as { photo_id: string; user_id: string }[] });
  const [likes, reposts, saves, comments] = ids.length
    ? await Promise.all([
        supabase.from("photo_likes").select("photo_id, user_id").in("photo_id", ids).limit(20000),
        supabase.from("photo_reposts").select("photo_id, user_id").in("photo_id", ids).limit(20000),
        userId ? supabase.from("photo_saves").select("photo_id, user_id").in("photo_id", ids).eq("user_id", userId) : none,
        supabase.from("photo_comments").select("photo_id, user_id").in("photo_id", ids).limit(20000),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const count = (list: { photo_id: string; user_id: string }[] | null) => {
    const m = new Map<string, number>();
    const me = new Set<string>();
    for (const x of list || []) {
      m.set(x.photo_id, (m.get(x.photo_id) || 0) + 1);
      if (userId && x.user_id === userId) me.add(x.photo_id);
    }
    return { m, me };
  };
  const L = count(likes.data as never);
  const R = count(reposts.data as never);
  const S = count(saves.data as never);
  const C = count(comments.data as never);
  return rows.map((r) => ({
    id: r.id,
    url: r.url,
    pics: r.pics,
    posters: r.posters,
    views: r.view_count || 0,
    text: r.post_text || (r.caption && r.caption !== "Cover photo" ? r.caption : null),
    hidden: !!r.hidden,
    title: r.title || null,
    place: r.place || null,
    link: r.link_url || null,
    onlyMe: r.audience === "only_me",
    canComment: r.allow_comments !== false,
    canRepost: r.allow_reposts !== false,
    likes: L.m.get(r.id) || 0,
    reposts: R.m.get(r.id) || 0,
    comments: C.m.get(r.id) || 0,
    liked: L.me.has(r.id),
    saved: S.me.has(r.id),
    reposted: R.me.has(r.id),
    social: ids.includes(r.id),
    sound: r.sound_id || r.sound_title ? { id: r.sound_id || null, title: r.sound_title || null, pic: r.sound_pic || null } : null,
    cover: { x: r.cover_x ?? 50, y: r.cover_y ?? 50 },
    biz: bizFor(r),
  }));
}
