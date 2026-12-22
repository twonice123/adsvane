"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { logIn } from "../signup/actions";

// The first screen for people who aren't logged in: sign in, or create an account.
export default function SignInScreen({ deleted = false }: { deleted?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // Wrong passwords in a row: the 1st-3rd say "Wrong password", the 4th and later show an error.
  const [fails, setFails] = useState(0);
  const ready = (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) || email.replace(/\D/g, "").length >= 7) && pw.length > 0;

  // Only a tap on Log in signs you in. The form itself never submits, so a phone that
  // fills in a saved password (and tries to send the form by itself) or the keyboard's
  // Go/Enter key can't log you in without that tap.
  async function submit() {
    if (!ready || busy) return;
    setErr("");
    setBusy(true);
    let r: Awaited<ReturnType<typeof logIn>>;
    try {
      r = await logIn(email, pw);
    } catch {
      r = { error: "We couldn't sign you in. Please try again." };
    }
    if (r.ok) {
      if (r.code) return window.location.assign("/verify-code");
      router.refresh();
      return;
    }
    setBusy(false);
    if (r.wrong) {
      const n = fails + 1;
      setFails(n);
      setPw("");
      setErr(n >= 4 ? "Error: too many incorrect password attempts. Please try again later." : "Wrong password. Please try again.");
      return;
    }
    setErr(r.error || "Please try again.");
  }

  return (
    <div className="si">
      <header className="si-top">
        <span className="si-logo">Goo<span>zio</span></span>
        <p className="si-tag">Find trusted local pros near you</p>
      </header>
      <form className="si-box" onSubmit={(e) => e.preventDefault()} noValidate>
        {deleted && <p className="ok" role="status">Your account was deleted. Thanks for being part of Goozio.</p>}
        <h1>Sign in</h1>
        <p className="si-sub">Welcome back to Goozio</p>
        <label htmlFor="si-email">Email or phone number</label>
        <input id="si-email" className="si-in" type="text" autoComplete="username" inputMode="email" autoCapitalize="none" placeholder="Email or +1 555 123 4567" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="si-pw">Password</label>
        <div className="si-pw">
          <input id="si-pw" className="si-in" type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" fill={show ? "none" : "currentColor"} />
              {show && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </div>
        {err && <p className="err si-err" role="alert">{err}</p>}
        <button type="button" onClick={submit} className={`si-go${ready ? " on" : ""}`} disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <div className="si-links">
          <Link className="si-forgot" href={`/forgot${email.includes("@") ? `?email=${encodeURIComponent(email.trim())}` : ""}`}>🔑 Forgot password?</Link>
          <Link className="si-create" href="/signup">Create account →</Link>
        </div>
      </form>
    </div>
  );
}
