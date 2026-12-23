import type { Metadata } from "next";
import type { SupabaseClient } from "@supabase/supabase-js";

// What a shared business link shows in WhatsApp, Messages, Facebook, X, Telegram...:
// the business's profile picture, its name and the post's words.
// Without a profile picture, a shared post shows its own picture (or the video's cover frame).
export async function bizShareMeta(supabase: SupabaseClient, slug: string, photo?: string | null): Promise<Metadata | null> {
  const { data: biz } = await supabase.from("businesses").select("id, slug, name, category, city, description, logo_url").eq("slug", slug).maybeSingle();
  if (!biz) return null;
  let image: string | null = biz.logo_url;
  let words: string | null = null;
  const pid = photo && /^[0-9a-f-]{36}$/i.test(photo) ? photo : null;
  if (pid) {
    const { data: p } = await supabase.from("business_photos").select("url, poster_url, post_text, caption, title").eq("id", pid).eq("business_id", biz.id).maybeSingle();
    if (p) {
      words = p.title || p.post_text || p.caption || null;
      if (!image) image = p.poster_url || (/\.(mp4|mov|webm|m4v)(\?|$)/i.test(p.url) ? null : p.url);
    }
  }
  const description = (words || biz.description || `${biz.name} · ${biz.category}${biz.city ? ` in ${biz.city}` : ""} on Goozio`).slice(0, 160);
  const url = `/b/${biz.slug}${pid ? `?photo=${pid}` : ""}`;
  return {
    icons: biz.logo_url ? { icon: biz.logo_url, apple: biz.logo_url } : undefined,
    openGraph: {
      type: "profile",
      siteName: "Goozio",
      title: biz.name,
      description,
      url,
      images: image ? [{ url: image, alt: biz.name }] : undefined,
    },
    twitter: { card: "summary", title: biz.name, description, images: image ? [image] : undefined },
  };
}

// The sign-up page that logged-out visitors (and link-preview robots) land on carries ?next=/b/<slug>.
export function bizFromNext(next?: string | null): { slug: string; photo: string | null } | null {
  if (!next) return null;
  try {
    const u = new URL(next, "https://x.invalid");
    const m = u.pathname.match(/^\/b\/([^/]+)\/?$/);
    return m ? { slug: decodeURIComponent(m[1]), photo: u.searchParams.get("photo") } : null;
  } catch {
    return null;
  }
}
