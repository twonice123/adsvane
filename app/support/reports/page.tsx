import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import ReportList, { type R } from "./ReportList";

export const metadata = { title: "Reports", robots: { index: false } };
export const dynamic = "force-dynamic";

// Support staff only: copyright, trademark and other reports on posts, videos and sounds.
export default async function Reports() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?who=member&next=/support/reports");
  const { data: admin } = await supabase.rpc("is_support_admin");
  if (!admin) notFound();
  const { data } = await supabase.rpc("report_queue");
  const list = (data as R[]) || [];
  const open = list.filter((r) => r.status === "open").length;
  return (
    <div className="wrap narrow" style={{ paddingBottom: 90 }}>
      <h1 className="ex-h">Reports</h1>
      <p className="muted" style={{ marginTop: -6 }}>
        {open ? `${open} waiting for review` : "No reports waiting."} · <Link href="/support/inbox">Support inbox</Link> · <Link href="/copyright">Copyright policy</Link>
      </p>
      <ReportList list={list} />
    </div>
  );
}
