import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import CodeForm from "./CodeForm";

export const metadata = { title: "Enter your code", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VerifyCode({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/");
  return (
    <div className="wrap narrow" style={{ margin: "26px auto 50px" }}>
      <div className="card su-card">
        <p className="eyebrow">2-step verification</p>
        <h1 style={{ marginTop: 4 }}>Check your email</h1>
        <p className="sub">We sent a 6-digit code to <b style={{ overflowWrap: "anywhere" }}>{me.email}</b>. Type it here to finish logging in. It works for 10 minutes.</p>
        <CodeForm next={next} />
        <form action="/auth/signout" method="post" style={{ marginTop: 14 }}>
          <button className="b ghost" type="submit" style={{ width: "100%" }}>Log out</button>
        </form>
      </div>
    </div>
  );
}
