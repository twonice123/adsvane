import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { loadSecurity } from "@/lib/security";
import Security from "../../Security";
import { Top } from "../ui";
import { emailReady } from "@/lib/email";
import { EmailStep, PhoneStep } from "./Steps";

export const metadata = { title: "Two-factor authentication", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function TwoStep() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Fsecurity%2Ftwo-step");
  const { settings } = await loadSecurity(supabase, me.id);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Two-factor authentication (2FA)" intro="Require a second verification factor at sign-in to protect your account even if your password is compromised. You can enable more than one method." />
      <EmailStep on={settings.email_2step} email={me.email} ready={emailReady()} />
      <PhoneStep phone={settings.phone} />
      <Security part="app" />
      <div style={{ height: 40 }} />
    </div>
  );
}
