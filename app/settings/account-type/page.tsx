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
  const { data: biz } = await supabase.from("businesses").select("id").eq("owner_id", me.id).eq("personal", false).order("created_at").limit(1).maybeSingle();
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
          <>
            <div className="sp-row">
              <span className="sp-txt"><b>Personal account</b><small>Your profile shows your picture, name, bio and reposts.</small></span>
            </div>
            <div className="sp-row">
              <span className="sp-txt">
                <b>Business account</b>
                <small>Includes everything in a personal account, plus:</small>
                <ul className="at-list">
                  <li>Business address and map directions</li>
                  <li>Business phone number and Contact button</li>
                  <li>Service category, hours and social links</li>
                  <li>Reviews, rating and a review QR code</li>
                  <li>Listing in search and Explore</li>
                </ul>
              </span>
            </div>
            <div className="sp-row">
              <a className="b" style={{ flex: 1, textAlign: "center" }} href="/dashboard/new">Switch to business account</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
