import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "@/lib/auth";
import { Row } from "./security/ui";
import Personal from "./Personal";
import { disconnect } from "./actions";
import AccountControls from "./AccountControls";

export const metadata = { title: "Settings", robots: { index: false } };
export const dynamic = "force-dynamic";

const NETS = [
  { key: "instagram", name: "Instagram", note: "Share your posts to Instagram too", ready: true },
  { key: "facebook", name: "Facebook", note: "Share your posts to your Facebook Page", ready: true },
  { key: "tiktok", name: "TikTok", note: "Share your videos to TikTok", ready: false },
];

const CONNECT_MSG: Record<string, { ok?: string; err?: string }> = {
  ok: { ok: "Connected! Your Facebook Page and Instagram are linked." },
  cancelled: { err: "Connecting was cancelled. Tap Connect to try again." },
  failed: { err: "We couldn't connect. Please try again." },
  nopage: { err: "We didn't find a Facebook Page on that account. Create a Facebook Page for your business, then tap Connect again." },
  soon: { err: "Connecting is almost ready. We're finishing the setup with Instagram and Facebook." },
};

export default async function Settings({ searchParams }: { searchParams: Promise<{ email?: string; connect?: string; ig?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const me = await getMe(supabase);
  if (!me) redirect("/login?next=%2Fsettings");
  const { data: conns } = await supabase.from("social_connections").select("provider, account_name").eq("user_id", me.id);
  const linked = new Map<string, string[]>();
  for (const c of (conns as { provider: string; account_name: string | null }[]) || []) linked.set(c.provider, [...(linked.get(c.provider) || []), c.account_name || "Connected"]);
  const cm = sp.connect ? CONNECT_MSG[sp.connect] : undefined;
  const [{ data: pause }, { count: bizCount }] = await Promise.all([
    supabase.from("account_pauses").select("user_id").eq("user_id", me.id).maybeSingle(),
    supabase.from("businesses").select("id", { count: "exact", head: true }).eq("owner_id", me.id),
  ]);
  const { data: myBiz } = await supabase.from("businesses").select("id").eq("owner_id", me.id).order("created_at").limit(1).maybeSingle();
  return (
    <div className="wrap narrow dwrap" style={{ marginTop: 22 }}>
      <h1>Settings</h1>
      <section className="card set-card">
        <h2>Account type</h2>
        {myBiz ? (
          <div className="set-row">
            <div>
              <b>Business account</b>
              <small>Your business page is on. People can find it, see your posts and contact you.</small>
            </div>
            <a className="b ghost" href={`/dashboard/${myBiz.id}`}>My business page</a>
          </div>
        ) : (
          <div className="set-row">
            <div>
              <b>Personal account</b>
              <small>Switch to business to get a business page: pick your service, add your picture and, if you want, your location.</small>
            </div>
            <a className="b" href="/dashboard/new">Switch to business</a>
          </div>
        )}
      </section>
      <Personal email={me.email || ""} changed={sp.email === "changed"} />
      <div className="sp-list set-card">
        <Row href="/settings/security" icon="shield" title="Security and privacy" note="Two-factor authentication, active sessions, password, content visibility, delegated access" />
      </div>
      <section className="card set-card">
        <h2>Connected accounts</h2>
        <p className="sub">Post once on Goozio and share it to your other pages at the same time.</p>
        {cm?.ok && <p className="ok" role="status">{cm.ok}{sp.ig === "none" ? " (No Instagram was found. Make your Instagram a Professional account linked to this Page, then connect again.)" : ""}</p>}
        {cm?.err && <p className="err" role="alert">{cm.err}</p>}
        {NETS.map((n) => {
          const names = linked.get(n.key);
          return (
            <div key={n.name} className="set-row">
              <div>
                <b>{n.name}</b>
                <small>{names ? `Connected: ${names.join(", ")}` : n.note}</small>
              </div>
              {!n.ready ? (
                <button type="button" className="b ghost" disabled>Coming soon</button>
              ) : names ? (
                <form action={disconnect}>
                  <input type="hidden" name="provider" value={n.key} />
                  <button className="b ghost" type="submit">Disconnect</button>
                </form>
              ) : (
                <a className="b" href="/api/connect/meta/start">Connect</a>
              )}
            </div>
          );
        })}
      </section>
      <AccountControls paused={!!pause} isBusiness={(bizCount || 0) > 0} />
      <form action="/auth/signout" method="post" style={{ marginTop: 18 }}>
        <button className="b ghost" type="submit" style={{ width: "100%" }}>Sign out</button>
      </form>
    </div>
  );
}
