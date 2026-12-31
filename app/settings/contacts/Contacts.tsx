"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ic, Switch } from "../security/ui";
import { removeContacts, saveContacts, setSuggest, type Match } from "./actions";

type Picked = { email?: string[]; tel?: string[] };
type ContactsApi = { select: (props: string[], o: { multiple: boolean }) => Promise<Picked[]> };

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// Same rules as the database: lowercased email, last 10 digits of a phone number.
async function hashContacts(list: Picked[]) {
  const keys = new Set<string>();
  for (const c of list) {
    for (const e of c.email || []) if (e.includes("@")) keys.add(e.trim().toLowerCase());
    for (const t of c.tel || []) {
      const d = t.replace(/\D/g, "");
      if (d.length >= 7) keys.add(d.slice(-10));
    }
  }
  return Promise.all([...keys].map(sha));
}

export default function Contacts({ suggest, hasPhone, synced, start }: { suggest: boolean; hasPhone: boolean; synced: number; start: Match[] }) {
  const [on, setOn] = useState(suggest);
  const [count, setCount] = useState(synced);
  const [matches, setMatches] = useState(start);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [sure, setSure] = useState(false);
  const [can, setCan] = useState<boolean | null>(null);
  useEffect(() => setCan(!!(navigator as Navigator & { contacts?: ContactsApi }).contacts?.select), []);

  async function flip() {
    setBusy("suggest");
    setErr("");
    const r = await setSuggest(!on).catch(() => ({ error: "Couldn't save. Please try again." }));
    setBusy("");
    if (r.error) return setErr(r.error);
    setOn(!on);
  }

  async function pick() {
    const api = (navigator as Navigator & { contacts?: ContactsApi }).contacts;
    if (!api) return;
    setErr("");
    setMsg("");
    let list: Picked[] = [];
    try {
      list = await api.select(["email", "tel"], { multiple: true });
    } catch {
      return;
    }
    if (!list.length) return;
    setBusy("pick");
    const r: Awaited<ReturnType<typeof saveContacts>> = await saveContacts(await hashContacts(list)).catch(() => ({ error: "Couldn't add your contacts. Please try again." }));
    setBusy("");
    if (r.error) return setErr(r.error);
    setCount(r.count ?? count);
    setMatches(r.matches ?? []);
    setMsg(r.matches?.length ? "Contacts added. People you know are listed below." : "Contacts added. None of them can be suggested on Goozio yet.");
  }

  async function remove() {
    if (!sure) return setSure(true);
    setBusy("remove");
    const r = await removeContacts().catch(() => ({ error: "Couldn't remove your contacts. Please try again." }));
    setBusy("");
    setSure(false);
    if (r.error) return setErr(r.error);
    setCount(0);
    setMatches([]);
    setMsg("Your synced contacts were removed from Goozio.");
  }

  return (
    <>
      <div className="sp-list" style={{ marginTop: 14 }}>
        <div className="sp-sw-row">
          <span className="sp-ic"><Ic n="contacts" /></span>
          <span className="sp-txt">
            <b>Suggest your account to contacts</b>
            <small>
              People who have your email address{hasPhone ? " or phone number" : ""} saved in their contacts may see your account as a suggestion.
              {!hasPhone && <> To include your phone number, <Link href="/settings/profile">add it in Personal details</Link>.</>}
            </small>
          </span>
          <Switch on={on} busy={busy === "suggest"} label="Suggest your account to contacts" onClick={flip} />
        </div>
      </div>

      <p className="sp-head">Sync contacts</p>
      <div className="sp-list">
        <div className="sp-sw-row" style={{ flexWrap: "wrap" }}>
          <span className="sp-ic"><Ic n="people" /></span>
          <span className="sp-txt">
            <b>Add contacts from your phone</b>
            <small>
              Choose contacts to find people you know on Goozio. Only a secure code of each email and phone number is saved, never names or readable numbers.
              {count > 0 && <> <b style={{ display: "inline", color: "var(--ink)" }}>{count} synced.</b></>}
            </small>
            {can === false && <small style={{ marginTop: 6 }}>This browser doesn&apos;t allow websites to open your contacts. On Android, open Goozio in Chrome to use this.</small>}
          </span>
          <button type="button" className="sp-pill" disabled={!can || busy === "pick"} onClick={pick}>{busy === "pick" ? "Adding…" : "Choose"}</button>
        </div>
        <div className="sp-sw-row">
          <span className="sp-txt">
            <button type="button" className="sp-btn sp-danger" disabled={!count || busy === "remove"} onClick={remove}>
              {sure ? "Tap again to remove all synced contacts" : "Remove previously synced contacts"}
            </button>
            <small>Remove all contacts you synced to Goozio from our servers.</small>
          </span>
        </div>
      </div>
      {err && <p className="err" role="alert" style={{ margin: "10px 4px" }}>{err}</p>}
      {msg && <p className="sp-ok" role="status" style={{ margin: "10px 4px" }}>{msg}</p>}

      {matches.length > 0 && (
        <>
          <p className="sp-head">People you may know</p>
          <div className="sp-list">
            {matches.map((m) => (
              <Link key={m.user_id} className="pymk" href={m.personal ? `/u/${m.user_id}` : `/b/${m.slug}`}>
                {m.logo_url ? <img src={m.logo_url} alt="" /> : <span className="pymk-ph" />}
                <span className="sp-txt"><b>{m.name}</b><small>{m.personal ? "Personal account" : "Business"}</small></span>
                <span className="sp-chev" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
