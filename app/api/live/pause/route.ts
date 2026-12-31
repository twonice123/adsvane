import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The host's phone left the live page (closed the tab, went to another app): pause the live.
// It ends by itself if the host doesn't come back within 5 minutes.
export async function POST(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing live" }, { status: 400 });
  const supabase = await createClient();
  await supabase.rpc("live_pause", { p_live: id, p_on: true });
  return NextResponse.json({ ok: true });
}
