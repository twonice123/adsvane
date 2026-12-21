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
      <Top title="Security status" />
      <div className="sp-hero">
        <div className="sp-big"><Ic n="shield" /></div>
        <p>{todo ? `${todo} ${todo === 1 ? "recommendation" : "recommendations"} to strengthen your account security.` : "All recommended security settings are enabled."}</p>
      </div>
      <div className="sp-list" style={{ marginTop: 14 }}>
        <Item ok={twoStepOn} title="Two-factor authentication (2FA)" href="/settings/security/two-step" note={twoStepOn ? "Enabled. A second verification step is required at sign-in." : "Not enabled. Add a second verification step at sign-in."} />
        <Item ok={!!settings.phone} title="Phone" href="/settings/security/two-step#phone" note={settings.phone ? <>{settings.phone}<br />Last updated: {day(settings.phone_updated_at)}</> : "No phone number on file."} />
        <Item ok title="Email" href="/settings" note={me.email} />
        <Item ok title="Active sessions" href="/settings/security/devices" note={`${devices.length || 1} active ${devices.length === 1 ? "session" : "sessions"}. Revoke any you don't recognize.`} />
        <Item ok title="Security activity" href="/settings/security/alerts" note={removed.count ? `A session was revoked in the last 30 days.` : "No suspicious activity detected in the last 30 days."} />
        <Item ok={!!trusted} title="Trusted contacts" href="/settings/security/trusted" note={trusted ? `${trusted} trusted ${trusted === 1 ? "contact" : "contacts"} configured.` : "No trusted contacts configured."} />
        <Item ok title="Password" href="/settings/security/password" note={pwEvent ? `Last changed on ${day(pwEvent.created_at)}.` : "Use a strong, unique password."} />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
