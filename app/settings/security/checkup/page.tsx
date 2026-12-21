import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { loadDevices, loadSecurity } from "@/lib/security";
import { Ic, Top } from "../ui";

export const metadata = { title: "Security checkup", robots: { index: false } };
export const dynamic = "force-dynamic";

const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");

function Item({ ok, title, note, href }: { ok: boolean; title: string; note: React.ReactNode; href: string }) {
  return (
    <Link className="sp-row" href={href}>
      <span className={ok ? "sp-ok" : "sp-warn"} style={{ width: 26, height: 26, flex: "none" }}><Ic n={ok ? "check" : "warn"} /></span>
      <span className="sp-txt"><b>{title}</b><small>{note}</small></span>
      <span className="sp-chev" aria-hidden="true">›</span>
    </Link>
  );
}

export default async function Checkup() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Fcheckup");
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [{ settings, twoStepOn }, devices, { data: pwEvent }, { count: trusted }] = await Promise.all([
    loadSecurity(supabase, me.id),
    loadDevices(supabase),
    supabase.from("security_events").select("created_at").eq("user_id", me.id).eq("kind", "password").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("trusted_contacts").select("id", { count: "exact", head: true }).eq("owner_id", me.id),
  ]);
  const removed = await supabase.from("security_events").select("id", { count: "exact", head: true }).eq("user_id", me.id).in("kind", ["device_removed", "devices_removed"]).gte("created_at", since);
  const todo = [!twoStepOn, !settings.phone, !trusted].filter(Boolean).length;
  return (
    <div className="wrap narrow dwrap">
      <Top title="Security checkup" />
      <div className="sp-hero">
        <div className="sp-big"><Ic n="shield" /></div>
        <p>{todo ? `${todo} ${todo === 1 ? "tip" : "tips"} left to make your account even safer.` : "Well done! You've finished every tip to keep your account safe."}</p>
      </div>
      <div className="sp-list" style={{ marginTop: 14 }}>
        <Item ok={twoStepOn} title="2-step verification" href="/settings/security/two-step" note={twoStepOn ? "On. We check it's really you when you log in." : "Add an extra check when you log in."} />
        <Item ok={!!settings.phone} title="Phone" href="/settings/security/two-step#phone" note={settings.phone ? <>{settings.phone}<br />Last updated: {day(settings.phone_updated_at)}</> : "Add a phone number to your account."} />
        <Item ok title="Email" href="/settings" note={me.email} />
        <Item ok title="Your devices" href="/settings/security/devices" note={`Logged in on ${devices.length || 1} ${devices.length === 1 ? "device" : "devices"}. Remove any you don't know.`} />
        <Item ok title="Security activity" href="/settings/security/alerts" note={removed.count ? `You removed a device in the last 30 days.` : "No unusual activity in the last 30 days."} />
        <Item ok={!!trusted} title="Trusted family and friends" href="/settings/security/trusted" note={trusted ? `${trusted} ${trusted === 1 ? "person" : "people"} can vouch for you.` : "Add someone who can vouch for you if you're locked out."} />
        <Item ok title="Password" href="/settings/security/password" note={pwEvent ? `You updated your password on ${day(pwEvent.created_at)}.` : "Use a strong password you don't use anywhere else."} />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
