import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { roleName } from "@/lib/access";
import Accept from "./Accept";

export const metadata = { title: "Help manage an account", robots: { index: false } };
export const dynamic = "force-dynamic";

type Invite = { business_id: string; business_name: string; role: string; invitee_email: string; status: string; expired: boolean; for_me: boolean };

export default async function AccessInvite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const me = await getMe(supabase);
  const ok = /^[0-9a-f-]{36}$/i.test(token);
  const { data } = ok ? await supabase.rpc("access_invite", { p_token: token }) : { data: null };
  const inv = ((data as Invite[] | null) || [])[0];
  let body: React.ReactNode;
  if (!inv || inv.status === "revoked") body = <p className="sub">This invitation has been revoked. Request a new link.</p>;
  else if (inv.status === "active") body = inv.for_me ? <Link className="b" href={`/dashboard/${inv.business_id}`}>Open {inv.business_name}</Link> : <p className="sub">This invitation has already been accepted.</p>;
  else if (inv.expired) body = <p className="sub">This invitation has expired. Request a new link.</p>;
  else if (!inv.for_me)
    body = (
      <>
        <p className="sub">This invitation was issued to a different email. You are signed in as <b>{me?.email}</b>. Sign out, then open the link again and sign in with the invited email.</p>
        <form action="/auth/signout" method="post"><button className="b ghost" type="submit">Sign out</button></form>
      </>
    );
  else
    body = (
      <>
        <p className="sub">Assigned role: <b>{roleName(inv.role)}</b>. The owner&apos;s password is not shared, and access can be revoked at any time.</p>
        <Accept token={token} />
      </>
    );
  return (
    <div className="wrap narrow" style={{ margin: "26px auto 50px" }}>
      <div className="card su-card">
        <p className="eyebrow">Delegated access</p>
        <h1 style={{ marginTop: 4 }}>{inv && inv.status !== "revoked" ? `Access invitation: ${inv.business_name}` : "Invitation"}</h1>
        {body}
      </div>
    </div>
  );
}
