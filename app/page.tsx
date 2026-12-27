import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import SignInScreen from "./components/SignInScreen";

export const dynamic = "force-dynamic";

// Logged out: the sign-in screen. Logged in: straight to your own page, like Instagram or Facebook.
// The round service icons that used to be here now live at /services (menu: Browse services).
export default async function Landing({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) return <SignInScreen deleted={!!sp.deleted} />;
  const { data } = await supabase.from("businesses").select("id").eq("owner_id", me.id).eq("personal", false).order("created_at").limit(1).maybeSingle();
  redirect(data ? `/dashboard/${data.id}` : "/me");
}
