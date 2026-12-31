import type { Metadata } from "next";
import Gallery from "@/app/components/Gallery";
import { exploreFeed } from "@/lib/explore-feed";
import NearAsk from "./NearAsk";
import LiveNow from "@/app/live/LiveNow";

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
      <LiveNow />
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
