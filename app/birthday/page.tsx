import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import SignupShell from "@/app/components/SignupShell";
import BirthForm from "./BirthForm";

export const metadata = { title: "Add your date of birth", robots: { index: false } };
export const dynamic = "force-dynamic";

// Members who joined before dates of birth were asked for add theirs once.
export default async function Birthday({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") && !sp.next.startsWith("/birthday") ? sp.next : "/";
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/");
  const { data } = await supabase.from("birthdates").select("birth_date").eq("user_id", me.id).maybeSingle();
  if (data) redirect(next);
  return (
    <SignupShell>
      <BirthForm next={next} />
      <form action="/auth/signout" method="post" style={{ marginTop: 14 }}>
        <button className="b ghost" type="submit" style={{ width: "100%" }}>Log out</button>
      </form>
    </SignupShell>
  );
}
