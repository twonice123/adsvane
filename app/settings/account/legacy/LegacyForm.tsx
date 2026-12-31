"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { removeLegacy, saveLegacy } from "../../details-actions";

type P = { name: string; email: string };
const FAIL = { error: "Couldn't save. Please try again." };

export default function LegacyForm({ name, email, choice, trusted }: P & { choice: string; trusted: P[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState(!name);
  const [n, setN] = useState(name);
  const [e, setE] = useState(email);
  const [c, setC] = useState(choice);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setMsg({});
    const r = await saveLegacy(n, e, c).catch(() => FAIL);
    setBusy(false);
    setMsg(r);
    if (!r.error) {
      setEdit(false);
      router.refresh();
    }
  }
  async function remove() {
    setBusy(true);
    const r = await removeLegacy().catch(() => FAIL);
    setBusy(false);
    setMsg(r);
    if (!r.error) {
      setN("");
      setE("");
      setEdit(true);
      router.refresh();
    }
  }

  if (!edit)
    return (
      <>
        <p className="sp-head">Legacy contact</p>
        <div className="sp-list">
          <div className="sp-row">
            <span className="sp-txt"><b>{name}</b><small style={{ overflowWrap: "anywhere" }}>{email}</small></span>
          </div>
          <div className="sp-row">
            <span className="sp-txt"><b>Account preference</b><small>{choice === "delete" ? "Delete my account permanently" : "Memorialize my account"}</small></span>
          </div>
          <div className="sp-row">
            <button className="b ghost" type="button" style={{ flex: 1 }} onClick={() => { setEdit(true); setMsg({}); }}>Change</button>
            <button className="b ghost" type="button" style={{ flex: 1 }} disabled={busy} onClick={remove}>Remove</button>
          </div>
        </div>
        {msg.ok && <p className="ok" role="status">{msg.ok}</p>}
      </>
    );

  return (
    <form onSubmit={save} noValidate>
      <p className="sp-head">Legacy contact</p>
      <div className="sp-list">
        <div className="sp-form" style={{ borderTop: 0 }}>
          {trusted.length > 0 && (
            <div className="fld">
              <label htmlFor="lg-pick">Choose from your trusted contacts</label>
              <select id="lg-pick" value="" onChange={(ev) => { const t = trusted[Number(ev.target.value)]; if (t) { setN(t.name); setE(t.email); } }}>
                <option value="">Select a contact</option>
                {trusted.map((t, i) => <option key={t.email} value={i}>{t.name} ({t.email})</option>)}
              </select>
            </div>
          )}
          <div className="fld">
            <label htmlFor="lg-name">Full name</label>
            <input id="lg-name" type="text" autoCapitalize="words" value={n} onChange={(ev) => setN(ev.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="lg-email">Email address</label>
            <input id="lg-email" type="email" inputMode="email" autoCapitalize="none" value={e} onChange={(ev) => setE(ev.target.value)} />
          </div>
        </div>
      </div>
      <p className="sp-head">Account preference</p>
      <div className="sp-list">
        <div className="sp-form" style={{ borderTop: 0 }}>
          <div className="sp-roles" style={{ margin: 0 }}>
            <label className="sp-role">
              <input type="radio" name="lg-choice" checked={c === "memorial"} onChange={() => setC("memorial")} />
              <span><b>Memorialize my account</b><small>Your profile stays visible with &ldquo;Remembering&rdquo; next to your name. No one can log in or make changes.</small></span>
            </label>
            <label className="sp-role">
              <input type="radio" name="lg-choice" checked={c === "delete"} onChange={() => setC("delete")} />
              <span><b>Delete my account permanently</b><small>Your profile, posts and information are permanently removed.</small></span>
            </label>
          </div>
        </div>
      </div>
      {msg.error && <p className="err" role="alert">{msg.error}</p>}
      <div className="btns" style={{ marginTop: 14 }}>
        <button className="b" type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        {name && <button className="b ghost" type="button" onClick={() => { setEdit(false); setN(name); setE(email); setC(choice); setMsg({}); }}>Cancel</button>}
      </div>
    </form>
  );
}
