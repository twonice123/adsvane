import type { SupabaseClient } from "@supabase/supabase-js";

export type Story = { id: string; url: string; poster_url: string | null; is_video: boolean; created_at: string };

// A business's stories from the last 24 hours, oldest first (the order they play).
export async function loadStories(supabase: SupabaseClient, businessId: string): Promise<Story[]> {
  const since = new Date(Date.now() - 864e5).toISOString();
  const { data } = await supabase
    .from("stories")
    .select("id, url, poster_url, is_video, created_at")
    .eq("business_id", businessId)
    .gt("created_at", since)
    .order("created_at", { ascending: true })
    .limit(50);
  return (data as Story[]) || [];
}
