"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { savePhone, startEmailStep, stopEmailStep } from "../actions";
import CodeForm from "@/app/verify-code/CodeForm";

// Email: each time you log in, we email a 6-digit code you type to finish logging in.
export function EmailStep({ on, email, ready }: { on: boolean; email: string; ready: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  async function turnOn() {
    setBusy(true);
    setMsg({});
    const r = await startEmailStep().catch(() => ({ error: "We couldn't send the email. Please try again." }) as { ok?: string; error?: string });
    setBusy(false);
    if (r.error) return setMsg({ err: r.error });
    setMsg({ ok: r.ok });
    setAsking(true);
  }
  async function turnOff() {
    setBusy(true);
    setMsg({});
    const r = await stopEmailStep().catch(() => ({ error: "Couldn't turn it off. Please try again." }));
    setBusy(false);
    if (r.error) return setMsg({ err: r.error });
    router.refresh();
  }
  return (
    <section className="card set-card">
      <h2>Email code {on ? <span className="sp-tag green">On</span> : ready ? <span className="sp-tag gray">Off</span> : <span className="sp-tag gray">Coming soon</span>}</h2>
      <p className="sub">Each time you log in, we&apos;ll email a 6-digit code to <b style={{ overflowWrap: "anywhere" }}>{email}</b>. You type it to finish logging in, on any phone or computer, even your own.</p>
      {on ? (
        <button type="button" className="b ghost" onClick={turnOff} disabled={busy}>{busy ? "Turning off…" : "Turn off"}</button>
      ) : !ready ? (
        <p className="sp-note">This starts working as soon as email sending is connected.</p>
      ) : asking ? (
        <>
          {msg.ok && <p className="okline" role="status">{msg.ok} Type it below to turn this on.</p>}
          <CodeForm purpose="setup" onDone={() => { setAsking(false); setMsg({}); router.refresh(); }} />
        </>
      ) : (
        <button type="button" className="b" onClick={turnOn} disabled={busy}>{busy ? "Sending…" : "Turn on"}</button>
      )}
      {msg.err && <p className="err" role="alert">{msg.err}</p>}
    </section>
  );
}

// Phone number: saved now; text message codes come when texting is set up.
export function PhoneStep({ phone }: { phone: string | null }) {
  const router = useRouter();
  const [edit, setEdit] = useState(!phone);
  const [val, setVal] = useState(phone || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    const r = await savePhone(val).catch(() => ({ error: "Couldn't save. Please try again." }) as { ok?: string; error?: string });
    setBusy(false);
    if (r.error) return setMsg({ err: r.error });
    setMsg({ ok: r.ok });
    setEdit(false);
    router.refresh();
  }
  return (
    <section className="card set-card" id="phone">
      <h2>Phone number <span className="sp-tag gray">Text codes coming soon</span></h2>
      <p className="sub">Add your mobile number. Soon you&apos;ll be able to get your login code by text message.</p>
      {!edit ? (
        <div className="set-row">
          <div><b>{phone}</b><small>Your phone number</small></div>
          <button type="button" className="b ghost" onClick={() => { setEdit(true); setMsg({}); }}>Change</button>
        </div>
      ) : (
        <form onSubmit={save} noValidate>
          <div className="fld">
            <label htmlFor="sp-phone">Mobile number</label>
            <input id="sp-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={val} onChange={(e) => setVal(e.target.value)} />
            <small className="muted">Include your country code, like +1 or +44.</small>
          </div>
          <div className="btns">
            <button className="b" type="submit" disabled={busy}>{busy ? "Saving…" : "Save number"}</button>
            {phone && <button className="b ghost" type="button" onClick={() => { setEdit(false); setVal(phone); setMsg({}); }}>Cancel</button>}
          </div>
        </form>
      )}
      {msg.ok && <p className="okline" role="status">{msg.ok}</p>}
      {msg.err && <p className="err" role="alert">{msg.err}</p>}
    </section>
  );
}
