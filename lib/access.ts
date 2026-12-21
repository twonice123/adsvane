import type { SupabaseClient } from "@supabase/supabase-js";
import { PROMOTIONS_ON } from "@/lib/flags";

// Shared access: what someone you invite can do on your business page.
export type Role = "full" | "posts" | "ads" | "view";
export const ROLES: { key: Role; name: string; note: string }[] = [
  { key: "full", name: "Full access", note: "Everything you can do, except passwords, security and deleting the account." },
  { key: "posts", name: "Posts and stories", note: "Add, edit and delete posts, videos and stories." },
  ...(PROMOTIONS_ON ? [{ key: "ads" as Role, name: "Ads", note: "Run and stop ads for your page." }] : []),
  { key: "view", name: "View only", note: "See your page, posts and reviews. Can't change anything." },
];
export const roleName = (r: string) => ({ full: "Full access", posts: "Posts and stories", ads: "Ads", view: "View only" })[r] || r;

// A business the signed-in person may manage: their own, or one shared with them.
// need: "full" (edit profile), "posts", "ads" or "view".
export async function managed<T extends { owner_id: string }>(
  supabase: SupabaseClient,
  id: string,
  userId: string | undefined,
  need: Role,
  cols = "*"
): Promise<(T & { _helper: boolean }) | null> {
  if (!userId || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sel = cols === "*" ? "*" : cols.includes("owner_id") ? cols : `${cols}, owner_id`;
  const { data } = await supabase.from("businesses").select(sel).eq("id", id).maybeSingle();
  const row = data as unknown as T | null;
  if (!row) return null;
  if (row.owner_id === userId) return { ...row, _helper: false };
  const { data: ok } = await supabase.rpc("can_manage", { p_business: id, p_need: need });
  return ok ? { ...row, _helper: true } : null;
}
