import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";

export const dynamic = "force-dynamic";

// A copy of everything the account owns, as one JSON file. Only the signed-in user's own rows (RLS).
const BY_USER: [string, string][] = [
  ["member_profiles", "user_id"],
  ["customers", "user_id"],
  ["security_settings", "user_id"],
  ["trusted_contacts", "owner_id"],
  ["account_access", "owner_id"],
  ["photo_likes", "user_id"],
  ["photo_saves", "user_id"],
  ["photo_reposts", "user_id"],
  ["photo_comments", "user_id"],
  ["business_saves", "user_id"],
  ["reviews", "customer_id"],
  ["support_messages", "user_id"],
  ["social_connections", "user_id"],
  ["security_events", "user_id"],
];
const HIDE = new Set(["access_token", "refresh_token", "token", "code_hash", "unsubscribe_token", "token_hash"]);

function clean(rows: Record<string, unknown>[] | null) {
  return (rows || []).map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !HIDE.has(k))));
}

export async function GET() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) return NextResponse.redirect(new URL("/login?next=%2Fsettings%2Faccount%2Fdata", process.env.NEXT_PUBLIC_SITE_URL || "https://goozio.com"));
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    account: { id: me.id, email: me.email },
  };
  const { data: biz } = await supabase.from("businesses").select("*").eq("owner_id", me.id);
  out.businesses = clean(biz);
  const ids = (biz || []).map((b) => b.id as string);
  if (ids.length) {
    const { data: posts } = await supabase.from("business_photos").select("*").in("business_id", ids);
    out.posts = clean(posts);
  }
  await Promise.all(
    BY_USER.map(async ([t, col]) => {
      const { data } = await supabase.from(t).select("*").eq(col, me.id).limit(5000);
      out[t] = clean(data as Record<string, unknown>[] | null);
    }),
  );
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="goozio-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
