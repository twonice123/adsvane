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
        <Row href="/settings/security/checkup" icon="check" title="Security status" note="Review your account protection settings" />
        <Row href="/settings/security/alerts" icon="bell" title="Security alerts" note="Sign-in and account activity from the last 7 days" />
        <Row href="/settings/security/devices" icon="phone" title="Active sessions" note="Devices currently signed in to your account" value={String(devices.length || 1)} />
        <Row href="/settings/security/two-step" icon="lock" title="Two-factor authentication (2FA)" value={twoStepOn ? "On" : "Off"} on={twoStepOn} />
        <Row href="/settings/security/password" icon="key" title="Password" />
        <SaveLogin />
        <Row href="/settings/security/trusted" icon="people" title="Trusted contacts" note="Contacts who can verify your identity during account recovery" value={trusted ? String(trusted) : undefined} />
      </div>
      <p className="sp-head">Privacy</p>
      <div className="sp-list">
        <Minors start={settings.allow_minors} />
        <Row href="/settings/security/report" icon="flag" title="Report a problem" note="Report copyright or trademark infringement, or other content that breaks our rules" />
        <Row href="/copyright" icon="shield" title="Copyright policy" />
      </div>
      <p className="sp-head">Permissions</p>
      <div className="sp-list">
        <Row href="/settings/security/shared" icon="share" title="Delegated access" note="Grant role-based access to your account without sharing your password" value={helpers ? String(helpers) : undefined} />
      </div>
      <p className="sp-head">Account management</p>
      <div className="sp-list">
        <Row href="/settings/account/delete" icon="warn" title="Deactivate or delete account" note="Temporarily deactivate or permanently delete your account" />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
