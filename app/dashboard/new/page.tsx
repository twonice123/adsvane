import StartForm from "@/app/signup/StartForm";
import SignupShell from "@/app/components/SignupShell";
import { createClient } from "@/lib/supabase/server";
import { newBusinessTypes } from "@/lib/queries";

export const metadata = { title: "Create your business profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NewBusiness() {
  // The Profile name typed on Create account is saved on the login: use it instead of asking again.
  let name = "";
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const meta = (data?.claims?.user_metadata ?? {}) as Record<string, unknown>;
    name = String(meta.preferred_name ?? "").trim().slice(0, 120);
  } catch {}
  return (
    <SignupShell>
      <StartForm needAccount={false} initialName={name} extraTypes={await newBusinessTypes(await createClient())} />
    </SignupShell>
  );
}
