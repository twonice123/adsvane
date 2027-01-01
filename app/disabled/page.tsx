import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import DisabledCard from "./DisabledCard";

export const metadata = { title: "Account disabled", robots: { index: false } };
export const dynamic = "force-dynamic";

// Shown to a member whose account was disabled (their date of birth is under the minimum age).
// Their page and posts are hidden; they can appeal through Help & support.
export default async function Disabled() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/");
  const { data } = await supabase.from("account_disabled").select("disabled_at").eq("user_id", me.id).is("restored_at", null).maybeSingle();
  if (!data) redirect("/");
  return (
    <DisabledCard />
  );
}
