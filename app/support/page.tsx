import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { ago } from "@/lib/time";
import Chat from "./Chat";

export const metadata = { title: "Help & support", robots: { index: false } };
export const dynamic = "force-dynamic";

type T = { user_id: string; label: string; last_body: string; last_at: string; needs_reply: boolean; topic: string | null };

// Members: chat with Goozio support. Support staff: the inbox of everyone who wrote in.
export default async function Support() {
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?who=member&next=/support");
  const { data: admin } = await supabase.rpc("is_support_admin");
  if (!admin) {
    return (
      <div className="wrap narrow sc-wrap">
        <Chat userId={me.id} me={me.id} staff={false} title="Goozio support" />
      </div>
    );
  }
  const { data } = await supabase.rpc("support_threads");
  const list = (data as T[]) || [];
  const waiting = list.filter((t) => t.needs_reply).length;
  return (
    <div className="wrap narrow" style={{ paddingBottom: 90 }}>
      <h1 className="ex-h">Support inbox</h1>
      <p className="muted" style={{ marginTop: -6 }}>{waiting ? `${waiting} waiting for a reply` : "Everyone has an answer."}</p>
      {list.length === 0 ? (
        <p className="muted">No messages yet. When someone writes from Help &amp; support, they show up here.</p>
      ) : (
        <ul className="si-list">
          {list.map((t) => (
            <li key={t.user_id}>
              <Link href={`/support/${t.user_id}`} className={t.needs_reply ? "new" : undefined}>
                <span className="sc-av" aria-hidden="true">{t.label.slice(0, 1).toUpperCase()}</span>
                <span className="si-main">
                  <b>{t.label}</b>
                  {t.topic && <em className="si-topic">{t.topic}</em>}
                  <small>{t.needs_reply ? "" : "You: "}{t.last_body}</small>
                </span>
                <span className="si-when">{ago(t.last_at)}{t.needs_reply && <i aria-label="Needs a reply" />}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
