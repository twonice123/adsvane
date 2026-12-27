import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import StartForm from "./StartForm";
import SignupShell from "@/app/components/SignupShell";
import { newBusinessTypes } from "@/lib/queries";

export const metadata = { title: "Create account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Signup() {
  const supabase = await createClient();
  // Already signed in. Just created the account here (the page reloads once the login is saved),
  // or a personal account with no business page yet: ask Personal or Business.
  // With a business page already: straight to adding another one.
  const me = await getMe(supabase);
  const types = await newBusinessTypes(supabase);
  if (me) {
    const { count } = await supabase.from("businesses").select("id", { count: "exact", head: true }).eq("owner_id", me.id).eq("personal", false);
    if (count) redirect("/dashboard/new");
    const { data } = await supabase.auth.getClaims();
    const meta = (data?.claims?.user_metadata ?? {}) as Record<string, unknown>;
    const name = String(meta.preferred_name ?? "").trim().slice(0, 120);
    return (
      <SignupShell>
        <StartForm key="type" needAccount={false} chooseType initialName={name} extraTypes={types} />
      </SignupShell>
    );
  }
  return (
    <SignupShell>
        <StartForm key="new" needAccount extraTypes={types} />
        <p className="muted su-terms">By creating an account you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
        <p className="su-alt">
          Already have an account? <Link href="/">Sign in</Link>
        </p>
    </SignupShell>
  );
}
