import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../security/ui";
import LocationRow from "../LocationRow";
import Contacts from "./Contacts";
import type { Match } from "./actions";

export const metadata = { title: "Contacts and location", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ContactsPage() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fcontacts");
  const [{ data: s }, { count }, { data: matches }] = await Promise.all([
    supabase.from("security_settings").select("phone, suggest_contacts").eq("user_id", me.id).maybeSingle(),
    supabase.from("synced_contacts").select("h", { count: "exact", head: true }).eq("user_id", me.id),
    supabase.rpc("contact_matches"),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Contacts and location" back="/settings" />
      <Contacts suggest={!!s?.suggest_contacts} hasPhone={!!s?.phone} synced={count ?? 0} start={(matches as Match[]) || []} />
      <p className="sp-head">Location</p>
      <div className="sp-list">
        <LocationRow />
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
