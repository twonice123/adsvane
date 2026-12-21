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
      <h2>Email verification code {on ? <span className="sp-tag green">On</span> : ready ? <span className="sp-tag gray">Off</span> : <span className="sp-tag gray">Coming soon</span>}</h2>
      <p className="sub">A one-time passcode (OTP) is sent to <b style={{ overflowWrap: "anywhere" }}>{email}</b> at every sign-in, on any device. Enter it to complete authentication.</p>
      {on ? (
        <button type="button" className="b ghost" onClick={turnOff} disabled={busy}>{busy ? "Turning off…" : "Turn off"}</button>
      ) : !ready ? (
        <p className="sp-note">Available once the email delivery service is configured.</p>
      ) : asking ? (
        <>
          {msg.ok && <p className="okline" role="status">{msg.ok} Enter it below to enable email verification.</p>}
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
export function PhoneStep({ phone, profile = false }: { phone: string | null; profile?: boolean }) {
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
      {profile ? (
        <>
          <h2>Phone number</h2>
          <p className="sub">Used to sign in (with your password) and for SMS verification codes once SMS delivery is enabled.</p>
        </>
      ) : (
        <>
          <h2>SMS verification <span className="sp-tag gray">Coming soon</span></h2>
          <p className="sub">Uses the phone number in your Profile details. SMS delivery will be enabled in a future update.</p>
        </>
      )}
      {!edit ? (
        <div className="set-row">
          <div><b>{phone}</b><small>Mobile number on file</small></div>
          <button type="button" className="b ghost" onClick={() => { setEdit(true); setMsg({}); }}>Change</button>
        </div>
      ) : (
        <form onSubmit={save} noValidate>
          <div className="fld">
            <label htmlFor="sp-phone">Mobile number</label>
            <input id="sp-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={val} onChange={(e) => setVal(e.target.value)} />
            <small className="muted">International format, including country code (e.g. +1, +44).</small>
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
