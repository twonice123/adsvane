import { NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { LIVE_ON } from "@/lib/flags";
import { TITLE_MAX } from "@/lib/live";
import { cf, endLive } from "@/lib/live-server";

// Start and end a live (see lib/live-server.ts for the video service).

const off = () => NextResponse.json({ error: "Live video isn't available yet." }, { status: 503 });

export async function POST(req: Request) {
  const svc = cf();
  if (!LIVE_ON || !svc) return off();
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) return NextResponse.json({ error: "Log in to go live." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { title?: string; businessId?: string | null; lat?: number; lng?: number; cam?: unknown };
  console.log("live: start", JSON.stringify(body.cam ?? null).slice(0, 400));
  const title = String(body.title || "").trim().slice(0, TITLE_MAX);
  // Adults only: needs a date of birth on file showing 18+ (checked again in live_begin).
  const { data: ok } = await supabase.rpc("can_go_live");
  if (ok !== true) return NextResponse.json({ error: "Only members 18 or older can go LIVE. If you haven't added your date of birth yet, add it in Settings." }, { status: 403 });


  const made = await fetch(svc.base, {
    method: "POST",
    headers: svc.headers,
    body: JSON.stringify({ meta: { name: `goozio-${me.id}` }, recording: { mode: "off" } }),
  }).then((r) => r.json()).catch((e) => ({ errors: [{ message: String(e) }] }));
  const input = made?.result;
  if (!input?.uid || !input?.webRTC?.url || !input?.webRTCPlayback?.url) {
    console.error("live: video service refused", JSON.stringify(made?.errors ?? made));
    return NextResponse.json({ error: "We couldn't start your live. Try again in a minute." }, { status: 502 });
  }
  const { data: id, error } = await supabase.rpc("live_begin", {
    p_title: title,
    p_business: body.businessId || null,
    p_input: input.uid,
    p_publish: input.webRTC.url,
    p_play: input.webRTCPlayback.url,
    p_lat: Number.isFinite(body.lat) ? body.lat : null,
    p_lng: Number.isFinite(body.lng) ? body.lng : null,
  });
  if (error || !id) {
    console.error("live: live_begin failed", error?.message ?? "no id");
    await fetch(`${svc.base}/${input.uid}`, { method: "DELETE", headers: svc.headers }).catch(() => {});
    return NextResponse.json({ error: "We couldn't start your live. Try again in a minute." }, { status: 500 });
  }
  // Old video inputs from this host's earlier lives are no longer needed. Cleared after the
  // answer is sent, so going live isn't slowed down.
  after(async () => {
    const old = await fetch(svc.base, { headers: svc.headers }).then((r) => r.json()).catch(() => null);
    for (const x of (old?.result || []) as { uid: string; meta?: { name?: string } }[]) {
      if (x.uid !== input.uid && x.meta?.name === `goozio-${me.id}`) await fetch(`${svc.base}/${x.uid}`, { method: "DELETE", headers: svc.headers }).catch(() => {});
    }
  });
  return NextResponse.json({ id, publish: input.webRTC.url });
}

export async function DELETE(req: Request) {
  return endLive(new URL(req.url).searchParams.get("id"));
}

