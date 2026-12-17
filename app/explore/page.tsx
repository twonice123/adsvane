import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import Gallery from "@/app/components/Gallery";
import { toPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore" };

type B = { id: string; owner_id: string; slug: string; name: string; logo_url: string | null };
type Row = { id: string; business_id: string; url: string; caption: string | null; post_text: string | null; post_id: string | null; position: number | null; view_count: number | null; poster_url: string | null };

// Instagram-style Explore: posts and videos from every other business.
// Tap one and scroll: each next post comes from a different business.
export default async function Explore() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  const { data: bizRows } = await supabase.from("businesses").select("id, owner_id, slug, name, logo_url").limit(1000);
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

  // Keep each post's photos together, then take turns between businesses
  // (newest first) so scrolling moves from one business to the next.
  const posts = new Map<string, Row[]>();
  for (const r of rows) {
    const k = r.post_id || r.id;
    if (!posts.has(k)) posts.set(k, []);
    posts.get(k)!.push(r);
  }
  const queues = new Map<string, Row[][]>();
  for (const g of posts.values()) {
    const b = g[0].business_id;
    if (!queues.has(b)) queues.set(b, []);
    queues.get(b)!.push(g);
  }
  const order: Row[] = [];
  let lists = [...queues.values()];
  while (lists.length) {
    for (const q of lists) order.push(...q.shift()!);
    lists = lists.filter((q) => q.length);
  }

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
        initial={90}
        empty={<p className="muted">No posts from other businesses yet. Check back soon.</p>}
      />
    </div>
  );
}
