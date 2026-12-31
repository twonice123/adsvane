import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import AccountControls from "../../AccountControls";
import { Top } from "../../security/ui";

export const metadata = { title: "Deactivate or delete account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountManagement() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Faccount%2Fdelete");
  const [{ data: pause }, { count }] = await Promise.all([
    supabase.from("account_pauses").select("user_id").eq("user_id", me.id).maybeSingle(),
    supabase.from("businesses").select("id", { count: "exact", head: true }).eq("owner_id", me.id).eq("personal", false),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Deactivate or delete account" back="/settings/account" intro="Deactivate your account temporarily or delete it permanently." />
      <AccountControls paused={!!pause} isBusiness={(count || 0) > 0} />
    </div>
  );
}
