import type { SupabaseClient } from "@supabase/supabase-js";
import type { Story } from "@/lib/stories";

export type Highlight = { id: string; title: string; cover_url: string | null; items: Story[] };

// A business's highlights (oldest first, like Instagram's row) with what's inside each.
export async function loadHighlights(supabase: SupabaseClient, businessId: string): Promise<Highlight[]> {
  const [{ data: hl }, { data: items }] = await Promise.all([
    supabase.from("highlights").select("id, title, cover_url").eq("business_id", businessId).order("position").order("created_at").limit(100),
    supabase.from("highlight_items").select("id, highlight_id, url, poster_url, is_video, created_at").eq("business_id", businessId).order("position").order("created_at").limit(2000),
  ]);
  const by = new Map<string, Story[]>();
  for (const it of (items as (Story & { highlight_id: string })[]) || []) {
    const { highlight_id, ...s } = it;
    by.set(highlight_id, [...(by.get(highlight_id) || []), s]);
  }
  return ((hl as Omit<Highlight, "items">[]) || [])
    .map((h) => ({ ...h, items: by.get(h.id) || [] }))
    .filter((h) => h.items.length > 0);
}
