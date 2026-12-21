import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import Personal from "../Personal";
import { Top } from "../security/ui";
import { PhoneStep } from "../security/two-step/Steps";

export const metadata = { title: "Profile details", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfileDetails({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fprofile");
  const { data: s } = await supabase.from("security_settings").select("phone").eq("user_id", me.id).maybeSingle();
  return (
    <div className="wrap narrow dwrap">
      <Top title="Profile details" back="/settings" intro="Your contact details. Both can be used to sign in, and for two-factor authentication codes." />
      <Personal email={me.email || ""} changed={sp.email === "changed"} />
      <PhoneStep phone={(s?.phone as string | null) ?? null} profile />
      <div style={{ height: 40 }} />
    </div>
  );
}
