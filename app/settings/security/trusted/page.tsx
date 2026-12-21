import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../ui";
import Trusted from "./Trusted";

export const metadata = { title: "Trusted family and friends", robots: { index: false } };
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
      <Top title="Trusted family and friends" intro="Pick up to 5 family members or close friends. If you ever can't get into your account, our support team can ask them to confirm it's really you." />
      <Trusted list={(list as { id: string; contact_email: string; contact_name: string | null; relation: string }[]) || []} />
      {(trustMe as unknown[] | null)?.length ? (
        <>
          <p className="sp-head">People who trust you</p>
          <div className="sp-list">
            {(trustMe as { name: string; relation: string }[]).map((t, i) => (
              <div className="sp-row" key={i}>
                <span className="sp-txt"><b>{t.name}</b><small>Picked you as their {t.relation === "family" ? "family member" : "close friend"}. Support may ask you to confirm it&apos;s them.</small></span>
              </div>
            ))}
          </div>
        </>
      ) : null}
      <div style={{ height: 40 }} />
    </div>
  );
}
