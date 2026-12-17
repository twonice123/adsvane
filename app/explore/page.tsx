/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Logo } from "@/app/components/Logo";
import { focusStyle, type Business } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore businesses" };

type Tile = { id: string; business_id: string; url: string; poster_url: string | null; post_id: string | null; position: number | null };
const isVideo = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u);

// Everyone's pages, one after another, so people can scroll through businesses like a feed.
export default async function Explore() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  const { data: bizRows } = await supabase
    .from("businesses")
    .select("id, owner_id, slug, name, category, city, state, description, logo_url, logo_focus, cover_url, cover_focus")
    .order("created_at", { ascending: false })
    .limit(60);
  const all = (bizRows as Business[]) || [];
  const ids = all.map((b) => b.id);
  const { data: photoRows } = ids.length
    ? await supabase
        .from("business_photos")
        .select("id, business_id, url, poster_url, post_id, position")
        .in("business_id", ids)
        .eq("hidden", false)
        .order("created_at", { ascending: false })
        .limit(2000)
    : { data: [] };
  const tiles = new Map<string, Tile[]>();
  const last = new Map<string, number>();
  ((photoRows as Tile[]) || []).forEach((p, i) => {
    if (p.post_id && (p.position || 0) > 0) return; // one tile per post
    const list = tiles.get(p.business_id) || [];
    if (!last.has(p.business_id)) last.set(p.business_id, i);
    if (list.length < 6) list.push(p);
    tiles.set(p.business_id, list);
  });
  // Others first (busiest pages first), your own page at the end.
  const list = all
    .filter((b) => b.owner_id !== me?.id)
    .sort((a, b) => (last.get(a.id) ?? 1e9) - (last.get(b.id) ?? 1e9));

  return (
    <div className="wrap ex">
      <h1 className="ex-h">Explore</h1>
      {list.length === 0 && <p className="muted">No other businesses yet. Check back soon.</p>}
      {list.map((b) => {
        const t = tiles.get(b.id) || [];
        return (
          <article key={b.id} className="ex-card">
            <Link href={`/b/${b.slug}`} className="ex-top">
              <div className="ex-cover">{b.cover_url && <img src={b.cover_url} alt="" style={focusStyle(b.cover_focus)} />}</div>
              <div className="ex-who">
                <Logo name={b.name} url={b.logo_url} size="big" focus={b.logo_focus} />
                <div>
                  <b>{b.name}</b>
                  <small>{b.category} · {b.city}, {b.state}</small>
                </div>
              </div>
              {b.description && <p className="ex-bio">{b.description}</p>}
            </Link>
            {t.length > 0 && (
              <div className="ex-grid">
                {t.map((p) => (
                  <Link key={p.id} href={`/b/${b.slug}?photo=${p.id}`} className="ex-tile" aria-label={`Open a post from ${b.name}`}>
                    {isVideo(p.url) ? (
                      p.poster_url ? <img src={p.poster_url} alt="" loading="lazy" /> : <video src={p.url + "#t=0.1"} muted playsInline preload="metadata" />
                    ) : (
                      <img src={p.url} alt="" loading="lazy" />
                    )}
                    {isVideo(p.url) && <span className="ex-play" aria-hidden="true">▶</span>}
                  </Link>
                ))}
              </div>
            )}
            <Link href={`/b/${b.slug}`} className="b ex-go">View page</Link>
          </article>
        );
      })}
    </div>
  );
}
