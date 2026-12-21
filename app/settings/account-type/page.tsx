import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../security/ui";

export const metadata = { title: "Account type", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountType() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Faccount-type");
  const { data: biz } = await supabase.from("businesses").select("id").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle();
  return (
    <div className="wrap narrow dwrap">
      <Top title="Account type" back="/settings" />
      <div className="sp-list" style={{ marginTop: 14 }}>
        {biz ? (
          <div className="sp-row">
            <span className="sp-txt"><b>Business account</b><small>Your business profile is public. Users can find it, view your posts and contact you.</small></span>
            <a className="b ghost" style={{ flex: "none", padding: "7px 14px" }} href={`/dashboard/${biz.id}`}>View profile</a>
          </div>
        ) : (
          <div className="sp-row">
            <span className="sp-txt"><b>Personal account</b><small>Switch to a business account to create a business profile: select your service, add a profile picture and, optionally, a location.</small></span>
            <a className="b" style={{ flex: "none", padding: "7px 14px" }} href="/dashboard/new">Switch</a>
          </div>
        )}
      </div>
    </div>
  );
}
