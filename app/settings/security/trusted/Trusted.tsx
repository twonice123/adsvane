"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { addTrusted, removeTrusted } from "../actions";
import { Ic } from "../ui";

type T = { id: string; contact_email: string; contact_name: string | null; relation: string };

export default function Trusted({ list }: { list: T[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(list.length === 0);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [rel, setRel] = useState("family");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy("add");
    const r = await addTrusted(email, name, rel).catch(() => ({ error: "Couldn't add them. Please try again." }));
    setBusy("");
    if (r.error) return setErr(r.error);
    setEmail("");
    setName("");
    setOpen(false);
    router.refresh();
  }
  async function remove(id: string) {
    setBusy(id);
    const r = await removeTrusted(id).catch(() => ({ error: "Couldn't remove them. Please try again." }));
    setBusy("");
    if (r.error) return setErr(r.error);
    router.refresh();
  }

  return (
    <>
      <p className="sp-head">Your trusted contacts</p>
      <div className="sp-list">
        {list.length === 0 && <div className="sp-row"><span className="sp-txt"><small>No trusted contacts configured.</small></span></div>}
        {list.map((t) => (
          <div className="sp-row" key={t.id}>
            <span className="sp-ic"><Ic n="people" /></span>
            <span className="sp-txt"><b>{t.contact_name || t.contact_email}</b><small>{t.relation === "family" ? "Family member" : "Close friend"}{t.contact_name ? ` · ${t.contact_email}` : ""}</small></span>
            <button type="button" className="b ghost" style={{ padding: "7px 14px", flex: "none" }} disabled={busy === t.id} onClick={() => remove(t.id)}>{busy === t.id ? "…" : "Remove"}</button>
          </div>
        ))}
        {open ? (
          <form className="sp-form" onSubmit={add} noValidate>
            <div className="fld">
              <label htmlFor="tr-email">Email address</label>
              <input id="tr-email" type="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="fld">
              <label htmlFor="tr-name">Full name (optional)</label>
              <input id="tr-name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="sp-roles" role="radiogroup" aria-label="Relationship">
              {[["family", "Family member", "A parent, child, partner, brother or sister, cousin…"], ["close_friend", "Close friend", "A trusted person who can verify your identity"]].map(([k, t, n]) => (
                <label className="sp-role" key={k}>
                  <input type="radio" name="rel" value={k} checked={rel === k} onChange={() => setRel(k)} />
                  <span><b>{t}</b><small>{n}</small></span>
                </label>
              ))}
            </div>
            {err && <p className="err" role="alert">{err}</p>}
            <div className="btns">
              <button className="b" type="submit" disabled={busy === "add"}>{busy === "add" ? "Adding…" : "Add"}</button>
              {list.length > 0 && <button className="b ghost" type="button" onClick={() => { setOpen(false); setErr(""); }}>Cancel</button>}
            </div>
          </form>
        ) : (
          list.length < 5 && <button type="button" className="sp-row" style={{ color: "#6a3fb5", fontWeight: 700 }} onClick={() => setOpen(true)}>+ Add trusted contact</button>
        )}
      </div>
      {!open && err && <p className="err" role="alert">{err}</p>}
    </>
  );
}
