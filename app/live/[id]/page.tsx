import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { LIVE_ON } from "@/lib/flags";
import type { LiveRow } from "@/lib/live";
import LiveWatch, { Ended } from "../LiveWatch";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Live" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Watch a live, full screen.
export default async function WatchLive({ params }: { params: Promise<{ id: string }> }) {
  if (!LIVE_ON) notFound();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect(`/login?next=${encodeURIComponent(`/live/${id}`)}`);
  const { data } = await supabase
    .from("lives")
    .select("id, host_id, title, host_name, host_pic, host_link, status, comments_on, heart_count, viewer_count, peak_viewers, play_url, started_at, paused, host_seen_at")
    .eq("id", id)
    .maybeSingle();
  const live = data as LiveRow | null;
  if (!live || live.status !== "live") return <Ended name={live?.host_name || "This host"} pic={live?.host_pic || null} link={live?.host_link || "/explore"} />;
  if (live.host_id === me.id) redirect(`/live/go?resume=${live.id}`);
  return <LiveWatch live={live} me={me.id} />;
}
