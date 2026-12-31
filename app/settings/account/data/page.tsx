import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../../security/ui";

export const metadata = { title: "Download your data", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DownloadData() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Faccount%2Fdata");
  return (
    <div className="wrap narrow dwrap">
      <Top title="Download your data" back="/settings/account" intro="Get a copy of the information associated with your Goozio account." />
      <p className="sp-head">Your file includes</p>
      <div className="sp-list">
        <div className="sp-row"><span className="sp-txt"><b>Profile</b><small>Account, personal details and business profile information</small></span></div>
        <div className="sp-row"><span className="sp-txt"><b>Content</b><small>Posts, comments and reviews</small></span></div>
        <div className="sp-row"><span className="sp-txt"><b>Activity</b><small>Likes, saves, reposts and support messages</small></span></div>
        <div className="sp-row"><span className="sp-txt"><b>Security</b><small>Security settings, trusted contacts and account activity</small></span></div>
      </div>
      <a className="b" href="/settings/account/data/download" download style={{ display: "block", textAlign: "center", marginTop: 18 }}>Download data (JSON)</a>
      <p className="sp-foot">The file is in JSON format and downloads to this device right away. Photos and videos are included as links.</p>
      <div style={{ height: 40 }} />
    </div>
  );
}
