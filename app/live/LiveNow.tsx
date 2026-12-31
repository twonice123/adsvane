import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { LIVE_ON } from "@/lib/flags";
import { LiveNowRow, type LiveCard } from "./LiveNowRow";

export default async function LiveNow() {
  if (!LIVE_ON) return null;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (me) await supabase.rpc("live_sweep");
  // A live whose host has been gone 5 minutes is over (the database also ends it every minute).
  const since = new Date(Date.now() - 5 * 60_000).toISOString();
  const { data } = await supabase
    .from("lives")
    .select("id, host_id, host_name, host_pic, viewer_count")
    .eq("status", "live")
    .gt("host_seen_at", since)
    .order("viewer_count", { ascending: false })
    .limit(20);
  return <LiveNowRow lives={(data as LiveCard[]) || []} me={me?.id} />;
}
