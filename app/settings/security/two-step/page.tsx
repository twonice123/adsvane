import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { loadSecurity } from "@/lib/security";
import Security from "../../Security";
import { Top } from "../ui";
import { emailReady } from "@/lib/email";
import { EmailStep, PhoneStep } from "./Steps";

export const metadata = { title: "2-step verification", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TwoStep() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Ftwo-step");
  const { settings } = await loadSecurity(supabase, me.id);
  return (
    <div className="wrap narrow dwrap">
      <Top title="2-step verification" intro="Add an extra check when you log in, so only you can get in, even if someone learns your password. Pick one or more." />
      <EmailStep on={settings.email_2step} email={me.email} ready={emailReady()} />
      <PhoneStep phone={settings.phone} />
      <Security part="app" />
      <div style={{ height: 40 }} />
    </div>
  );
}
