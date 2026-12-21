import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Row } from "./security/ui";

export const metadata = { title: "Settings", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Settings() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings");
  const [{ count: biz }, { data: s }] = await Promise.all([
    supabase.from("businesses").select("id", { count: "exact", head: true }).eq("owner_id", me.id),
    supabase.from("security_settings").select("phone").eq("user_id", me.id).maybeSingle(),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <h1 style={{ marginBottom: 4 }}>Settings</h1>
      <p className="sp-head">Account</p>
      <div className="sp-list">
        <Row href="/settings/account-type" icon="app" title="Account type" value={biz ? "Business" : "Personal"} />
        <Row href="/settings/profile" icon="mail" title="Profile details" note={s?.phone ? `${me.email} · ${s.phone}` : me.email} />
      </div>
      <p className="sp-head">Security</p>
      <div className="sp-list">
        <Row href="/settings/security" icon="shield" title="Security and privacy" />
      </div>
      <p className="sp-head">Integrations</p>
      <div className="sp-list">
        <Row href="/settings/connected" icon="share" title="Connected accounts" />
      </div>
      <p className="sp-head">Account management</p>
      <div className="sp-list">
        <Row href="/settings/account" icon="warn" title="Deactivate or delete account" />
      </div>
      <form action="/auth/signout" method="post" style={{ marginTop: 18 }}>
        <button className="b ghost" type="submit" style={{ width: "100%" }}>Sign out</button>
      </form>
      <div style={{ height: 30 }} />
    </div>
  );
}
