import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Row, Top } from "../security/ui";

export const metadata = { title: "Account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountHub() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Faccount");
  const [{ data: biz }, { data: s }] = await Promise.all([
    supabase.from("businesses").select("id").eq("owner_id", me.id).eq("personal", false).order("created_at").limit(1).maybeSingle(),
    supabase.from("security_settings").select("legacy_name").eq("user_id", me.id).maybeSingle(),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Account" back="/settings" />
      <div className="sp-list" style={{ marginTop: 14 }}>
        {biz && <Row href="/settings/business" icon="app" title="Business details" note="Business name, service type, contact information and address" />}
        <Row href="/settings/profile" icon="mail" title="Personal details" note="Phone number, email and date of birth" />
        <Row href="/settings/security/password?from=account" icon="key" title="Password" />
        {!biz && <Row href="/settings/account-type" icon="app" title="Switch to business account" note="You're currently using a personal account. Switch to a business account to get a business profile, reviews and contact tools." />}
        <Row href="/settings/account/legacy" icon="people" title="Account legacy" note="Plan ahead for how your account will be managed." value={s?.legacy_name ? "On" : undefined} on={!!s?.legacy_name} />
        <Row href="/settings/account/data" icon="save" title="Download your data" note="Get a copy of your account information and activity." />
        <Row href="/settings/account/delete" icon="warn" title="Deactivate or delete account" />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
