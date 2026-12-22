import type { Metadata } from "next";
import { exploreFeed } from "@/lib/explore-feed";
import Clips from "./Clips";
import NearAsk from "../explore/NearAsk";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Clips" };

// Full-screen videos from businesses, swipe up for the next one (shops near you first).
export default async function ClipsPage() {
  const feed = await exploreFeed({ videosOnly: true });
  return (
    <>
      <NearAsk />
      <Clips videos={feed} />
    </>
  );
}
