"use server";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";

// Remember that this person opened a business's post (feeds the Explore mix).
export async function noteClick(slug: string) {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me || typeof slug !== "string" || slug.length > 200) return;
  const { data: b } = await supabase.from("businesses").select("id, owner_id, category").eq("slug", slug).maybeSingle();
  if (!b || b.owner_id === me.id) return;
  await supabase.from("explore_clicks").insert({ user_id: me.id, business_id: b.id, category: b.category });
}
