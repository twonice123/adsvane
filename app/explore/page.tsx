import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import Gallery from "@/app/components/Gallery";
import { toPosts } from "@/lib/posts";
import { rankExplore } from "@/lib/explore";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore" };

type B = { id: string; owner_id: string; slug: string; name: string; logo_url: string | null; cover_url: string | null; category: string };
type Row = { id: string; business_id: string; url: string; caption: string | null; post_text: string | null; post_id: string | null; position: number | null; view_count: number | null; poster_url: string | null };

// Instagram-style Explore: posts and videos from every other business.
// Tap one and scroll: each next post comes from a different business.
export default async function Explore() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  const { data: bizRows } = await supabase.from("businesses").select("id, owner_id, slug, name, logo_url, cover_url, category").limit(1000);
  const biz = new Map(((bizRows as B[]) || []).filter((b) => b.owner_id !== me?.id).map((b) => [b.id, b]));
  const ids = [...biz.keys()];
  const { data } = ids.length
    ? await supabase
        .from("business_photos")
        .select("id, business_id, url, caption, post_text, post_id, position, view_count, poster_url")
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
  const items = [...groups.values()].map((g) => {
    g.sort((a, b) => (a.position || 0) - (b.position || 0));
    return { id: g[0].id, business: g[0].business_id, category: biz.get(g[0].business_id)!.category, rows: g };
  });
  // Businesses that haven't posted yet still show, with their cover (or profile) picture.
  const posted = new Set(rows.map((r) => r.business_id));
  for (const b of biz.values()) {
    const url = b.cover_url || b.logo_url;
    if (posted.has(b.id) || !url) continue;
    const row: Row = { id: `pic-${b.id}`, business_id: b.id, url, caption: null, post_text: null, post_id: null, position: 0, view_count: 0, poster_url: null };
    items.push({ id: row.id, business: b.id, category: b.category, rows: [row] });
  }
  const order = rankExplore(items, likes, seen).flatMap((x) => x.rows);

  const feed = await toPosts(supabase, order, me?.id || null, (r) => {
    const b = biz.get(r.business_id!)!;
    return { name: b.name, slug: b.slug, logo_url: b.logo_url };
  });

  return (
    <div className="wrap ex">
      <h1 className="ex-h">Explore</h1>
      <Gallery
        photos={feed}
        loginNext="/explore"
        explore
        initial={90}
        empty={<p className="muted">No posts from other businesses yet. Check back soon.</p>}
      />
    </div>
  );
}
