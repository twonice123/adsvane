import type { Metadata } from "next";
import Link from "next/link";
import Gallery from "@/app/components/Gallery";
import { exploreFeed } from "@/lib/explore-feed";
import NearAsk from "./NearAsk";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore" };

// Instagram-style Explore: posts and videos from every other business.
// Tap one and scroll: each next post comes from a different business.
export default async function Explore() {
  const all = await exploreFeed();
  // Keep the grid's last row full (3 across), so it never ends with blank squares.
  // The posts left out are the lowest-ranked ones; they show again once more posts arrive.
  const feed = all.length > 3 ? all.slice(0, all.length - (all.length % 3)) : all;
  return (
    <div className="wrap ex">
      <NearAsk />
      <h1 className="ex-h">Explore</h1>
      <Gallery
        photos={feed}
        loginNext="/explore"
        explore
        initial={90}
        empty={<p className="muted">No posts from other businesses yet. Check back soon.</p>}
      />
      {feed.length > 0 && (
        <div className="ex-end">
          <span className="ex-end-ic" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          </span>
          <b>You&apos;re all caught up</b>
          <p>You&apos;ve seen the latest posts from businesses. Check back later for more.</p>
          <Link href="/services" className="ex-end-b">Browse services</Link>
        </div>
      )}
    </div>
  );
}
