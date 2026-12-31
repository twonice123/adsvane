import { createClient } from "@/lib/supabase/server";
import { LIVE_ON } from "@/lib/flags";
import { LiveNowRow, type LiveCard } from "./LiveNowRow";

export default async function LiveNow() {
  if (!LIVE_ON) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("lives")
    .select("id, host_name, host_pic, viewer_count")
    .eq("status", "live")
    .order("viewer_count", { ascending: false })
    .limit(20);
  return <LiveNowRow lives={(data as LiveCard[]) || []} />;
}
