import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";

export const dynamic = "force-dynamic";

// For the bell at the top of every page: signed in? how many new notifications?
export async function GET() {
  const supabase = await createClient();
  const user = await getMe(supabase);
  if (!user) return NextResponse.json({ signedIn: false, unread: 0 }, { headers: { "Cache-Control": "no-store" } });
  const [{ count }, { data: biz }] = await Promise.all([
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient", user.id).is("read_at", null),
    supabase.from("businesses").select("id, personal").eq("owner_id", user.id).order("created_at").limit(5),
  ]);
  const rows = (biz as { id: string; personal: boolean }[]) || [];
  const real = rows.filter((b) => !b.personal).map((b) => b.id);
  // bizId lets the phone's bottom + post straight away: to the business when there's
  // only one, or, for a personal account, to its own page.
  let bizId: string | null = real.length === 1 ? real[0] : null;
  if (!real.length) {
    bizId = rows.find((b) => b.personal)?.id ?? null;
    if (!bizId) {
      const { data } = await supabase.rpc("ensure_personal_page");
      bizId = typeof data === "string" ? data : null;
    }
  }
  return NextResponse.json({ signedIn: true, unread: count || 0, business: real.length > 0, bizId }, { headers: { "Cache-Control": "no-store" } });
}
