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
  if (!inv || inv.status === "revoked") body = <p className="sub">This invite was cancelled. Ask for a new link.</p>;
  else if (inv.status === "active") body = inv.for_me ? <Link className="b" href={`/dashboard/${inv.business_id}`}>Open {inv.business_name}</Link> : <p className="sub">This invite was already used.</p>;
  else if (inv.expired) body = <p className="sub">This invite has expired. Ask for a new link.</p>;
  else if (!inv.for_me)
    body = (
      <>
        <p className="sub">This invite is for another email. You&apos;re logged in as <b>{me?.email}</b>. Log out, then open the link again and log in with the email it was sent to.</p>
        <form action="/auth/signout" method="post"><button className="b ghost" type="submit">Log out</button></form>
      </>
    );
  else
    body = (
      <>
        <p className="sub">You&apos;ll be able to: <b>{roleName(inv.role)}</b>. You won&apos;t see their password, and they can remove you any time.</p>
        <Accept token={token} />
      </>
    );
  return (
    <div className="wrap narrow" style={{ margin: "26px auto 50px" }}>
      <div className="card su-card">
        <p className="eyebrow">Shared access</p>
        <h1 style={{ marginTop: 4 }}>{inv && inv.status !== "revoked" ? `Help manage ${inv.business_name}` : "Invite link"}</h1>
        {body}
      </div>
    </div>
  );
}
