import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { isVideo, toPosts } from "@/lib/posts";
import { rankExplore } from "@/lib/explore";
import { miles, type Point } from "@/lib/geo";

function point(lat: unknown, lng: unknown): Point | null {
  const a = Number(lat);
  const b = Number(lng);
  return Number.isFinite(a) && Number.isFinite(b) && (a !== 0 || b !== 0) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: a, lng: b } : null;
}
// Closest first: within 15 miles, then 60, then 200, then everywhere else.
const RINGS = [15, 60, 200];

type B = { id: string; owner_id: string; slug: string; name: string; logo_url: string | null; category: string; lat: number | null; lng: number | null };
type Row = { id: string; business_id: string; url: string; caption: string | null; post_text: string | null; post_id: string | null; position: number | null; view_count: number | null; poster_url: string | null; title?: string | null; place?: string | null; link_url?: string | null; audience?: string; allow_comments?: boolean; allow_reposts?: boolean; sound_id?: string | null; sound_title?: string | null; sound_pic?: string | null; cover_x?: number; cover_y?: number };

// Posts from every other business, in Explore order (nearby + what you like first).
// videosOnly: Clips, only posts whose first item is a video.
export async function exploreFeed({ videosOnly = false } = {}) {
  const supabase = await createClient();
  const me = await getMe(supabase);
  const { data: bizRows } = await supabase.from("businesses").select("id, owner_id, slug, name, logo_url, category, lat, lng").eq("personal", false).limit(1000);
  const biz = new Map(((bizRows as B[]) || []).filter((b) => b.owner_id !== me?.id).map((b) => [b.id, b]));
  const ids = [...biz.keys()];
  const { data } = ids.length
    ? await supabase
        .from("business_photos")
        .select("id, business_id, url, caption, post_text, post_id, position, view_count, poster_url, title, place, link_url, audience, allow_comments, allow_reposts, sound_id, sound_title, sound_pic, cover_x, cover_y")
        .in("business_id", ids)
        .eq("hidden", false)
        .order("created_at", { ascending: false })
        .limit(1500)
    : { data: [] };
  const rows = (data as Row[]) || [];

  // What this person opens most (last 3 days, else last 30) and what they've seen.
  const since = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  const [{ data: recent }, { data: seenRows }] = me
    ? await Promise.all([
        supabase.from("explore_clicks").select("category, created_at").gte("created_at", since(30)).order("created_at", { ascending: false }).limit(500),
        supabase.rpc("my_seen_photos", { p_days: 2 }),
      ])
    : [{ data: [] }, { data: [] }];
  const clicks = (recent as { category: string; created_at: string }[]) || [];
  const today = clicks.filter((c) => c.created_at >= since(3));
  const likes = new Map<string, number>();
  for (const c of today.length ? today : clicks) likes.set(c.category, (likes.get(c.category) || 0) + 1);
  const seen = new Set(((seenRows as { photo_id: string }[]) || []).map((r) => r.photo_id));

  // Keep each post's photos together (lead photo first), then order the posts.
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const k = r.post_id || r.id;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  const items = [...groups.values()]
    .map((g) => {
      g.sort((a, b) => (a.position || 0) - (b.position || 0));
      return { id: g[0].id, business: g[0].business_id, category: biz.get(g[0].business_id)!.category, rows: g };
    })
    .filter((x) => !videosOnly || isVideo(x.rows[0].url));
  // Where the viewer is: phone location if allowed, else a rough guess from their connection.
  const jar = await cookies();
  const hdr = await headers();
  const here =
    point(...(decodeURIComponent(jar.get("av_loc")?.value || "").split(",") as [string, string])) ||
    point(hdr.get("x-vercel-ip-latitude"), hdr.get("x-vercel-ip-longitude"));
  const ringOf = new Map<string, number>();
  if (here)
    for (const b of biz.values()) {
      const p = point(b.lat, b.lng);
      const d = p ? miles(here, p) : Infinity;
      const k = RINGS.findIndex((r) => d <= r);
      ringOf.set(b.id, k < 0 ? RINGS.length : k);
    }
  const order = rankExplore(items, likes, seen, (id) => ringOf.get(id) ?? 0).flatMap((x) => x.rows);

  return toPosts(supabase, order, me?.id || null, (r) => {
    const b = biz.get(r.business_id!)!;
    return { name: b.name, slug: b.slug, logo_url: b.logo_url };
  });
}
