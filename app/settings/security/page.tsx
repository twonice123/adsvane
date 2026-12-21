import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { loadDevices, loadSecurity } from "@/lib/security";
import { Row, Top } from "./ui";
import { Minors, SaveLogin } from "./Toggles";

export const metadata = { title: "Security and privacy", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SecurityHub() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity");
  const [{ settings, twoStepOn }, devices, { count: trusted }, { count: helpers }] = await Promise.all([
    loadSecurity(supabase, me.id),
    loadDevices(supabase),
    supabase.from("trusted_contacts").select("id", { count: "exact", head: true }).eq("owner_id", me.id),
    supabase.from("account_access").select("id", { count: "exact", head: true }).eq("owner_id", me.id).neq("status", "revoked"),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Security and privacy" back="/settings" />
      <p className="sp-head">Security</p>
      <div className="sp-list">
        <Row href="/settings/security/checkup" icon="check" title="Security checkup" note="See what's keeping your account safe" />
        <Row href="/settings/security/alerts" icon="bell" title="Security alerts" note="Account activity over the past 7 days" />
        <Row href="/settings/security/devices" icon="phone" title="Your devices" note="Where you're logged in" value={String(devices.length || 1)} />
        <Row href="/settings/security/two-step" icon="lock" title="2-step verification" value={twoStepOn ? "On" : "Off"} on={twoStepOn} />
        <Row href="/settings/security/password" icon="key" title="Password" />
        <SaveLogin />
        <Row href="/settings/security/trusted" icon="people" title="Trusted family and friends" note="People who can vouch for you if you ever get locked out" value={trusted ? String(trusted) : undefined} />
      </div>
      <p className="sp-head">Privacy</p>
      <div className="sp-list">
        <Minors start={settings.allow_minors} />
      </div>
      <p className="sp-head">Permissions</p>
      <div className="sp-list">
        <Row href="/settings/security/shared" icon="share" title="Shared access" note="Let someone help run your account without giving them your password" value={helpers ? String(helpers) : undefined} />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
