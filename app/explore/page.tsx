import type { Metadata } from "next";
import Gallery from "@/app/components/Gallery";
import { exploreFeed } from "@/lib/explore-feed";
import NearAsk from "./NearAsk";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Explore" };

// Instagram-style Explore: posts and videos from every other business.
// Tap one and scroll: each next post comes from a different business.
export default async function Explore() {
  const feed = await exploreFeed();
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
    </div>
  );
}
