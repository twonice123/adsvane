import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../security/ui";
import EditRow from "../EditRow";

export const metadata = { title: "Personal details", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PersonalDetails({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fprofile");
  const { data: s } = await supabase.from("security_settings").select("phone").eq("user_id", me.id).maybeSingle();
  return (
    <div className="wrap narrow dwrap">
      <Top title="Personal details" back="/settings/account" />
      {sp.email === "changed" && <p className="ok" role="status">Your email address was changed.</p>}
      <div className="sp-list" style={{ marginTop: 14 }}>
        <EditRow kind="phone" label="Phone number" value={(s?.phone as string | null) || ""} hint="Include your country code, starting with +." />
        <EditRow kind="email" label="Email" value={me.email || ""} />
      </div>
      <p className="sp-foot">Your phone number and email are used to log in, recover your account and verify it&apos;s you. They are private and are not shown on your profile.</p>
      <div style={{ height: 40 }} />
    </div>
  );
}
