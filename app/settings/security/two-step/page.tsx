import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { loadSecurity } from "@/lib/security";
import Security from "../../Security";
import { Top } from "../ui";
import { confirmEmailStep } from "../actions";
import { EmailStep, PhoneStep } from "./Steps";

export const metadata = { title: "2-step verification", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TwoStep({ searchParams }: { searchParams: Promise<{ confirm?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Ftwo-step");
  const confirmed = sp.confirm ? await confirmEmailStep(sp.confirm) : false;
  const { settings } = await loadSecurity(supabase, me.id);
  return (
    <div className="wrap narrow dwrap">
      <Top title="2-step verification" intro="Add an extra check when you log in, so only you can get in, even if someone learns your password. Pick one or more." />
      {sp.confirm && (confirmed ? <p className="ok" role="status">2-step verification by email is on.</p> : !settings.email_2step && <p className="err" role="alert">That link didn&apos;t work. Tap Turn on again and open the newest email on this device.</p>)}
      <EmailStep on={settings.email_2step} email={me.email} />
      <PhoneStep phone={settings.phone} />
      <Security part="app" />
      <div style={{ height: 40 }} />
    </div>
  );
}
