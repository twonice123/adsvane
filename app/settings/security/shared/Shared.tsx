"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ROLES, roleName, type Role } from "@/lib/access";
import { inviteHelper, leaveAccount, removeHelper } from "../actions";
import { Ic } from "../ui";

type Row = { id: string; invitee_email: string; role: string; status: string; token: string; created_at: string };

function ShareLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <div className="sp-link"><Ic n="share" /><span style={{ flex: 1 }}>{link}</span></div>
      <div className="btns">
        <button type="button" className="b" onClick={() => { navigator.clipboard?.writeText(link).then(() => setCopied(true), () => null); }}>{copied ? "Copied!" : "Copy link"}</button>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button type="button" className="b ghost" onClick={() => navigator.share({ title: "Goozio account access invitation", text: "You have been invited to access my Goozio account:", url: link }).catch(() => null)}>Send…</button>
        )}
      </div>
    </>
  );
}

export default function Shared({ businessId, rows }: { businessId: string; rows: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(rows.length === 0);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("posts");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const [ask, setAsk] = useState<Row | null>(null);
  const [showLink, setShowLink] = useState("");
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy("add");
    const r = await inviteHelper(businessId, email, role).catch(() => ({ error: "Couldn't make the link. Please try again." }) as { error?: string; link?: string });
    setBusy("");
    if (r.error || !r.link) return setErr(r.error || "Please try again.");
    setLink(r.link);
    router.refresh();
  }
  async function remove(r: Row) {
    setBusy(r.id);
    const res = await removeHelper(r.id).catch(() => ({ error: "Couldn't remove them. Please try again." }));
    setBusy("");
    setAsk(null);
    if (res.error) return setErr(res.error);
    router.refresh();
  }

  return (
    <>
      <p className="sp-head">Users with access</p>
      <div className="sp-list">
        {rows.length === 0 && <div className="sp-row"><span className="sp-txt"><small>No delegated users. Only you have access to this account.</small></span></div>}
        {rows.map((r) => (
          <div key={r.id}>
            <div className="sp-row">
              <span className="sp-ic"><Ic n="people" /></span>
              <span className="sp-txt">
                <b style={{ overflowWrap: "anywhere" }}>{r.invitee_email}</b>
                <small>{roleName(r.role)} · {r.status === "active" ? <span className="sp-ok">Active</span> : "Invitation pending"}</small>
              </span>
              <button type="button" className="b ghost" style={{ padding: "7px 14px", flex: "none" }} onClick={() => { setErr(""); setAsk(r); }}>Revoke</button>
            </div>
            {r.status === "pending" && (
              <div className="sp-pad" style={{ paddingTop: 0 }}>
                {showLink === r.id ? <ShareLink link={`${origin}/access/${r.token}`} /> : <button type="button" className="b ghost" style={{ padding: "6px 12px", fontSize: 14 }} onClick={() => setShowLink(r.id)}>Show invitation link</button>}
              </div>
            )}
          </div>
        ))}
        {link ? (
          <div className="sp-form">
            <b>Invitation link created</b>
            <p className="sp-note">Send this link to <b>{email}</b>. The recipient must sign in with this email to accept. The link expires in 7 days.</p>
            <ShareLink link={link} />
            <button type="button" className="b ghost" style={{ marginTop: 10 }} onClick={() => { setLink(""); setEmail(""); setOpen(false); }}>Done</button>
          </div>
        ) : open ? (
          <form className="sp-form" onSubmit={invite} noValidate>
            <div className="fld">
              <label htmlFor="sh-email">Email address</label>
              <input id="sh-email" type="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <small className="muted">The user signs in with this email. Your password is never shared.</small>
            </div>
            <p className="lbl" style={{ margin: "4px 0 6px", fontWeight: 600 }}>Role</p>
            <div className="sp-roles" role="radiogroup" aria-label="Role">
              {ROLES.map((r) => (
                <label className="sp-role" key={r.key}>
                  <input type="radio" name="role" value={r.key} checked={role === r.key} onChange={() => setRole(r.key)} />
                  <span><b>{r.name}</b><small>{r.note}</small></span>
                </label>
              ))}
            </div>
            {err && <p className="err" role="alert">{err}</p>}
            <div className="btns">
              <button className="b" type="submit" disabled={busy === "add"}>{busy === "add" ? "Creating link…" : "Create invitation link"}</button>
              {rows.length > 0 && <button className="b ghost" type="button" onClick={() => { setOpen(false); setErr(""); }}>Cancel</button>}
            </div>
          </form>
        ) : (
          <button type="button" className="sp-row" style={{ color: "#6a3fb5", fontWeight: 700 }} onClick={() => setOpen(true)}>+ Add user</button>
        )}
      </div>
      {!open && !link && err && <p className="err" role="alert">{err}</p>}
      {ask && (
        <div className="cf-back" role="dialog" aria-modal="true" aria-labelledby="sh-rm" onClick={(e) => e.target === e.currentTarget && !busy && setAsk(null)}>
          <div className="cf-box">
            <h2 id="sh-rm">Revoke access for {ask.invitee_email}?</h2>
            <p>{ask.status === "active" ? "This user will immediately lose access to your account." : "The invitation link will be invalidated."}</p>
            <div className="cf-btns">
              <button type="button" className="b ghost" onClick={() => setAsk(null)} disabled={!!busy}>Cancel</button>
              <button type="button" className="b" onClick={() => remove(ask)} disabled={!!busy}>{busy ? "Revoking…" : "Revoke"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Accounts other people shared with me.
export function Managing({ rows }: { rows: { id: string; business_id: string; business_name: string; logo_url: string | null; role: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  if (!rows.length) return null;
  return (
    <>
      <p className="sp-head">Accounts you have access to</p>
      <div className="sp-list">
        {rows.map((r) => (
          <div className="sp-row" key={r.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.logo_url ? <img src={r.logo_url} alt="" width={38} height={38} style={{ borderRadius: "50%", objectFit: "cover", flex: "none" }} /> : <span className="sp-ic"><Ic n="people" /></span>}
            <span className="sp-txt"><b>{r.business_name}</b><small>{roleName(r.role)}</small></span>
            <Link className="b" style={{ padding: "7px 14px", flex: "none" }} href={`/dashboard/${r.business_id}`}>Open</Link>
            <button type="button" className="b ghost" style={{ padding: "7px 12px", flex: "none" }} disabled={busy === r.id} onClick={async () => { setBusy(r.id); await leaveAccount(r.id).catch(() => null); setBusy(""); router.refresh(); }}>Leave</button>
          </div>
        ))}
      </div>
    </>
  );
}
