import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Top } from "../../security/ui";
import LegacyForm from "./LegacyForm";

export const metadata = { title: "Account legacy", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Legacy() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings%2Faccount%2Flegacy");
  const [{ data: s }, { data: trusted }] = await Promise.all([
    supabase.from("security_settings").select("legacy_name,legacy_email,legacy_choice").eq("user_id", me.id).maybeSingle(),
    supabase.from("trusted_contacts").select("contact_name,contact_email").eq("owner_id", me.id).order("created_at"),
  ]);
  return (
    <div className="wrap narrow dwrap">
      <Top title="Account legacy" back="/settings/account" intro="Choose a legacy contact: someone you trust who can request that your account be memorialized or deleted if you pass away or can no longer manage it." />
      <LegacyForm
        name={(s?.legacy_name as string | null) || ""}
        email={(s?.legacy_email as string | null) || ""}
        choice={(s?.legacy_choice as string | null) || "memorial"}
        trusted={(trusted || []).map((t) => ({ name: t.contact_name as string, email: t.contact_email as string }))}
      />
      <p className="sp-foot">Your legacy contact can&apos;t log in to your account, read your messages or change your posts. Goozio verifies every request before taking action.</p>
      <div style={{ height: 40 }} />
    </div>
  );
}
