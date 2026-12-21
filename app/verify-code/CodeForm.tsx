"use client";
import { useState } from "react";
import { resendCode, verifyCode } from "./actions";

// Type the 6-digit code from the email. Used at login and when turning on 2-step by email.
export default function CodeForm({ next, purpose = "login", onDone }: { next?: string; purpose?: "login" | "setup"; onDone?: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg({});
    if (code.replace(/\D/g, "").length !== 6) return setMsg({ err: "Enter the 6-digit verification code." });
    setBusy(true);
    const r = await verifyCode(code).catch(() => ({ error: "We couldn't check the code. Please try again." }) as { ok?: true; error?: string });
    if (r.ok) {
      if (onDone) {
        setBusy(false);
        return onDone();
      }
      return window.location.assign(next || "/");
    }
    setBusy(false);
    setMsg({ err: r.error });
  }
  async function again() {
    setMsg({});
    setBusy(true);
    const r = await resendCode(purpose).catch(() => ({ error: "We couldn't send a code. Please try again." }) as { ok?: string; error?: string });
    setBusy(false);
    setCode("");
    setMsg(r.error ? { err: r.error } : { ok: r.ok });
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="fld">
        <label htmlFor="ev-code">Verification code</label>
        <input id="ev-code" className="code-in" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
      </div>
      {msg.err && <p className="err" role="alert">{msg.err}</p>}
      {msg.ok && <p className="okline" role="status">{msg.ok}</p>}
      <div className="btns">
        <button className="b" type="submit" disabled={busy}>{busy ? "Checking…" : purpose === "setup" ? "Turn on" : "Continue"}</button>
        <button className="b ghost" type="button" onClick={again} disabled={busy}>Resend code</button>
      </div>
    </form>
  );
}
