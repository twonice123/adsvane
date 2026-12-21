import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { EVENT_TEXT, loadDevices } from "@/lib/security";
import { deviceName, when } from "@/lib/device";
import { Ic, Top } from "../ui";

export const metadata = { title: "Security alerts", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Alerts() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Falerts");
  const since = Date.now() - 7 * 86400000;
  const [devices, { data: ev }] = await Promise.all([
    loadDevices(supabase),
    supabase.from("security_events").select("kind, created_at").eq("user_id", me.id).gte("created_at", new Date(since).toISOString()).order("created_at", { ascending: false }).limit(30),
  ]);
  const items = [
    ...devices.filter((d) => !d.current && new Date(d.created_at).getTime() > since).map((d) => ({ at: d.created_at, text: `New sign-in from ${deviceName(d.user_agent).name}`, warn: true })),
    ...((ev as { kind: string; created_at: string }[]) || []).map((e) => ({ at: e.created_at, text: EVENT_TEXT[e.kind] || "Account change", warn: false })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const current = devices.find((d) => d.current);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Security alerts" />
      <div className="sp-hero">
        <div className="sp-big"><Ic n="bell" /></div>
        <p>Sign-in and account activity from the last 7 days</p>
      </div>
      <div className="sp-list" style={{ marginTop: 14 }}>
        {items.length === 0 ? (
          <div className="sp-row"><span className="sp-ok" style={{ width: 26, height: 26, flex: "none" }}><Ic n="shield" /></span><span className="sp-txt"><b>No security issues detected</b></span></div>
        ) : (
          items.map((it, i) => (
            <div className="sp-row" key={i}>
              <span className={it.warn ? "sp-warn" : "sp-ok"} style={{ width: 26, height: 26, flex: "none" }}><Ic n={it.warn ? "warn" : "check"} /></span>
              <span className="sp-txt"><b>{it.text}</b><small>{when(it.at)}</small></span>
            </div>
          ))
        )}
      </div>
      {items.some((x) => x.warn) && <p className="sp-note" style={{ margin: "10px 4px 0" }}>Don&apos;t recognize a sign-in? <Link href="/settings/security/devices">Revoke the session</Link> and <Link href="/settings/security/password">reset your password</Link>.</p>}
      <p className="sp-head">Active sessions</p>
      <div className="sp-list">
        <Link className="sp-row" href="/settings/security/devices">
          <span className="sp-ic"><Ic n="phone" /></span>
          <span className="sp-txt"><b>{current ? deviceName(current.user_agent).name : "This device"}</b><small>Current session{devices.length > 1 ? ` + ${devices.length - 1} more` : ""}</small></span>
          <span className="sp-chev" aria-hidden="true">›</span>
        </Link>
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
