import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Start and end a live. The video links come from Cloudflare Stream (WebRTC):
// CF_ACCOUNT_ID and CF_STREAM_TOKEN (Stream: Edit) are set on Vercel, never in the code.
const CF = "https://api.cloudflare.com/client/v4/accounts";

export function cf() {
  const acc = process.env.CF_ACCOUNT_ID;
  const token = process.env.CF_STREAM_TOKEN;
  return acc && token ? { base: `${CF}/${acc}/stream/live_inputs`, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } } : null;
}

// Also used when the host's phone leaves the page (app/api/live/end).
export async function endLive(id: string | null) {
  if (!id) return NextResponse.json({ error: "Missing live" }, { status: 400 });
  const supabase = await createClient();
  const { data: inputId } = await supabase.rpc("live_end", { p_live: id });
  const svc = cf();
  if (svc && typeof inputId === "string" && inputId) {
    await fetch(`${svc.base}/${inputId}`, { method: "DELETE", headers: svc.headers }).catch(() => {});
  }
  return NextResponse.json({ ok: true });
}
