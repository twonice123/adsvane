import type { SupabaseClient } from "@supabase/supabase-js";
import { PROMOTIONS_ON } from "@/lib/flags";

// Shared access: what someone you invite can do on your business page.
export type Role = "full" | "posts" | "ads" | "view";
export const ROLES: { key: Role; name: string; note: string }[] = [
  { key: "full", name: "Administrator", note: "Full account access, excluding password, security settings and account deletion." },
  { key: "posts", name: "Content manager", note: "Create, edit and delete posts, videos and Quick posts." },
  ...(PROMOTIONS_ON ? [{ key: "ads" as Role, name: "Ads manager", note: "Create and manage ad campaigns." }] : []),
  { key: "view", name: "Viewer", note: "Read-only access to your page, posts and reviews." },
];
export const roleName = (r: string) => ({ full: "Administrator", posts: "Content manager", ads: "Ads manager", view: "Viewer" })[r] || r;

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
