import type { Metadata } from "next";
import { exploreFeed } from "@/lib/explore-feed";
import Reels from "./Reels";
import NearAsk from "../explore/NearAsk";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reels" };

// Full-screen videos from businesses, swipe up for the next one (shops near you first).
export default async function ReelsPage() {
  const feed = await exploreFeed({ videosOnly: true });
  return (
    <>
      <NearAsk />
      <Reels videos={feed} />
    </>
  );
}
