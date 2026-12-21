import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../ui";
import Shared, { Managing } from "./Shared";

export const metadata = { title: "Shared access", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SharedPage() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Fshared");
  const [{ data: biz }, { data: mine }] = await Promise.all([
    supabase.from("businesses").select("id, name").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle(),
    supabase.rpc("accounts_i_manage"),
  ]);
  const { data: rows } = biz
    ? await supabase.from("account_access").select("id, invitee_email, role, status, token, created_at").eq("business_id", biz.id).neq("status", "revoked").order("created_at", { ascending: false })
    : { data: [] };
  return (
    <div className="wrap narrow dwrap">
      <Top title="Shared access" intro="Let someone help run your account without giving them your password. You choose what they can do, and you can remove them any time." />
      {biz ? (
        <Shared businessId={biz.id} rows={(rows as { id: string; invitee_email: string; role: string; status: string; token: string; created_at: string }[]) || []} />
      ) : (
        <div className="sp-list"><div className="sp-row"><span className="sp-txt"><b>For business accounts</b><small>Switch to a business account to let someone help run your page.</small></span><Link className="b" style={{ flex: "none", padding: "8px 14px" }} href="/dashboard/new">Switch</Link></div></div>
      )}
      <Managing rows={(mine as { id: string; business_id: string; business_name: string; logo_url: string | null; role: string }[]) || []} />
      <div style={{ height: 40 }} />
    </div>
  );
}
