import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import Chat from "../Chat";

export const metadata = { title: "Support chat", robots: { index: false } };
export const dynamic = "force-dynamic";

type T = { user_id: string; label: string };

// Support staff answering one member.
export default async function SupportThread({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?who=member&next=/support");
  const { data: admin } = await supabase.rpc("is_support_admin");
  if (!admin || !/^[0-9a-f-]{36}$/i.test(uid)) notFound();
  const { data } = await supabase.rpc("support_threads");
  const t = ((data as T[]) || []).find((x) => x.user_id === uid);
  return (
    <div className="wrap narrow sc-wrap">
      <Chat userId={uid} me={me.id} staff title={t?.label || "Member"} back="/support/inbox" />
    </div>
  );
}
