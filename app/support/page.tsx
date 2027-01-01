import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import Chat from "./Chat";

export const metadata = { title: "Help & support", robots: { index: false } };
export const dynamic = "force-dynamic";

// Everyone (owners and customers) chats with Goozio support here.
// Staff answer from /support/inbox for now.
export default async function Support({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?who=member&next=/support");
  return (
    <div className="wrap narrow sc-wrap">
      <Chat userId={me.id} me={me.id} staff={false} title="Goozio support" email={me.email} startTopic={sp.topic} />
    </div>
  );
}
