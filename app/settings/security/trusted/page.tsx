import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../ui";
import Trusted from "./Trusted";

export const metadata = { title: "Trusted contacts", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TrustedPage() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Ftrusted");
  const [{ data: list }, { data: trustMe }] = await Promise.all([
    supabase.from("trusted_contacts").select("id, contact_email, contact_name, relation").eq("owner_id", me.id).order("created_at"),
    supabase.rpc("people_who_trust_me"),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Trusted contacts" intro="Designate up to 5 family members or close friends. If you lose access to your account, our support team may contact them to verify your identity." />
      <Trusted list={(list as { id: string; contact_email: string; contact_name: string | null; relation: string }[]) || []} />
      {(trustMe as unknown[] | null)?.length ? (
        <>
          <p className="sp-head">You are a trusted contact for</p>
          <div className="sp-list">
            {(trustMe as { name: string; relation: string }[]).map((t, i) => (
              <div className="sp-row" key={i}>
                <span className="sp-txt"><b>{t.name}</b><small>Listed you as {t.relation === "family" ? "a family member" : "a close friend"}. Support may contact you to verify their identity.</small></span>
              </div>
            ))}
          </div>
        </>
      ) : null}
      <div style={{ height: 40 }} />
    </div>
  );
}
