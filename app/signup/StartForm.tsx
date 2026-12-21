"use client";
import Link from "next/link";
import { useState } from "react";
import { STATES } from "@/lib/data";
import AddressInput from "@/app/components/AddressInput";
import { CAT_ORDER, CAT_TILES, catIcon } from "@/app/components/catTiles";
import type { Place } from "@/app/api/places/route";
import { createAccount } from "./actions";
import { startBusiness } from "@/app/dashboard/actions";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Red star next to a label: this box must be filled in.
const req = <span className="req" aria-hidden="true"> *</span>;

type Step = "names" | "password" | "service" | "where";

// Create an account, one short screen at a time:
// 1. email, name and profile name, 2. password, 3. pick your service, 4. where you work.
// Then the profile picture screen (/dashboard/[id]/setup).
// Already logged in (/dashboard/new): only the profile name, the service and where.
export default function StartForm({ needAccount, initialName = "" }: { needAccount: boolean; initialName?: string }) {
  // Already gave a Profile name when creating the account? Don't ask for it again.
  const steps: Step[] = needAccount ? ["names", "password", "service", "where"] : initialName ? ["service", "where"] : ["names", "service", "where"];
  const [i, setI] = useState(0);
  const step = steps[i];
  const [b, setB] = useState({ name: initialName, category: "", street: "", city: "", state: "", zip: "", show_address: true });
  const [email, setEmail] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [exists, setExists] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [hasAccount, setHasAccount] = useState(!needAccount);
  const set = (k: keyof typeof b, v: string | boolean) => { setErr(""); setB((x) => ({ ...x, [k]: v })); };
  const next = () => { setErr(""); setI((n) => Math.min(n + 1, steps.length - 1)); };

  // Typed or pasted a full address ("123 Main St, Sugar Land, TX 77478")? Fill the boxes from it.
  function typed(v: string) {
    const m = v.match(/^\s*(.+?),\s*([^,]+?),\s*([A-Za-z]{2})\.?\s*(\d{5})?(?:-\d{4})?(?:,\s*(?:USA|US|United States))?\s*$/);
    const st = m && STATES[m[3].toUpperCase()] ? m[3].toUpperCase() : "";
    setErr("");
    setB((x) => (m && st ? { ...x, street: m[1].trim(), city: m[2].trim(), state: st, zip: m[4] || x.zip } : { ...x, street: v }));
  }
  function pick(p: Place) {
    setB((x) => ({ ...x, street: p.street || p.label || x.street, city: p.city || x.city, state: p.state || x.state, zip: p.zip || x.zip }));
  }

  async function finish() {
    setBusy(true);
    let r: Awaited<ReturnType<typeof startBusiness>>;
    try {
      r = await startBusiness(b);
    } catch {
      r = { error: "Couldn't create your page. Please try again." };
    }
    if (r.id) {
      // A full page load so the menu and bottom bar pick up the new login.
      window.location.assign(`/dashboard/${r.id}/setup`);
      return;
    }
    setBusy(false);
    setErr(r.error || "Please try again.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setExists(false);
    if (step === "names") {
      if (needAccount) {
        if (!EMAIL.test(email.trim())) return setErr("Enter a valid email address.");
        if (!first.trim()) return setErr("Enter your first name.");
        if (!last.trim()) return setErr("Enter your last name.");
      }
      if (!b.name.trim()) return setErr("Enter your profile name. This is the name customers see on your page.");
      return next();
    }
    if (step === "password") {
      if (hasAccount) return next();
      if (pw.length < 8) return setErr("Use at least 8 characters for your password.");
      setBusy(true);
      let r: Awaited<ReturnType<typeof createAccount>>;
      try {
        r = await createAccount(email, pw, "/dashboard/new", { firstName: first, lastName: last, preferredName: b.name });
      } catch {
        r = { error: "We couldn't create your account. Please try again." };
      }
      setBusy(false);
      if (r.ok) {
        setHasAccount(true);
        return next();
      }
      if (r.confirm) return setConfirm(true);
      if (r.exists) setExists(true);
      return setErr(r.error || "Please try again.");
    }
    if (step === "service") {
      if (!b.category) return setErr("Pick what you do.");
      return next();
    }
    if (!b.city.trim()) return setErr("Enter your city.");
    if (!b.state) return setErr("Pick your state.");
    return finish();
  }

  if (confirm)
    return (
      <div className="ok">
        Almost done. We sent a link to <b>{email}</b>. Tap it to finish creating your account.
      </div>
    );

  const heads: Record<Step, [string, string]> = {
    names: needAccount
      ? ["Create your account", "Tell us who you are."]
      : ["Name your page", "This is the name people see at the top of your page."],
    password: ["Create a password", "You'll use your email and this password to log in."],
    service: ["Select your service", "What do you do? Pick the one that fits you best."],
    where: ["Where do you work?", "People near you will see your page first."],
  };
  const [h, sub] = heads[step];

  return (
    <form onSubmit={submit} noValidate className="st">
      <div className="st-bar" aria-hidden="true">
        {steps.map((_, k) => <span key={k} className={k <= i ? "on" : ""} />)}
      </div>
      <p className="st-step">Step {i + 1} of {steps.length}</p>
      <h1>{h}</h1>
      <p className="sub">{sub}</p>

      {step === "names" && (
        <div key="s1">
          {needAccount && (
            <>
              <div className="fld">
                <label htmlFor="st-email">Email{req}</label>
                <input id="st-email" type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setErr(""); setEmail(e.target.value); }} />
              </div>
              <div className="fld">
                <label htmlFor="st-first">First name{req}</label>
                <input id="st-first" type="text" autoComplete="given-name" maxLength={60} required value={first} onChange={(e) => { setErr(""); setFirst(e.target.value); }} placeholder="First name" />
              </div>
              <div className="fld">
                <label htmlFor="st-last">Last name{req}</label>
                <input id="st-last" type="text" autoComplete="family-name" maxLength={60} required value={last} onChange={(e) => { setErr(""); setLast(e.target.value); }} placeholder="Last name" />
              </div>
            </>
          )}
          <div className="fld">
            <label htmlFor="st-name">Profile name{req}</label>
            <input id="st-name" type="text" maxLength={120} autoFocus={!needAccount} value={b.name} onChange={(e) => set("name", e.target.value)} placeholder="Profile name" />
            <small className="muted">This is the name customers see on your page.</small>
          </div>
        </div>
      )}

      {step === "password" && (
        <div key="s2">
          <div className="fld">
            <label htmlFor="st-pw">Password{req}</label>
            <div className="pw">
              <input id="st-pw" type={show ? "text" : "password"} autoComplete="new-password" autoFocus value={pw} disabled={hasAccount} onChange={(e) => { setErr(""); setPw(e.target.value); }} />
              <button type="button" className="pw-eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>
            </div>
            <small className="muted">{hasAccount ? "Your account is created." : "At least 8 characters. Mix letters and numbers to keep it safe."}</small>
          </div>
        </div>
      )}

      {step === "service" && (
        <div key="s3" className="lp-tiles st-tiles" role="radiogroup" aria-label="Select your service">
          {CAT_ORDER.map((c) => {
            const t = CAT_TILES[c];
            const on = b.category === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                className={`lp-tile${on ? " on" : ""}`}
                onClick={() => { set("category", c); next(); }}
              >
                <span className="lp-tile-ic" style={{ background: t.color }}>{catIcon(t.icon)}</span>
                <span className="lp-tile-t">{c}</span>
              </button>
            );
          })}
        </div>
      )}

      {step === "where" && (
        <div key="s4">
          <div className="fld">
            <label htmlFor="st-street">Street address <span className="muted">(optional)</span></label>
            <AddressInput id="st-street" name="street" defaultValue={b.street} placeholder="Start typing, then pick your address" onPick={pick} onText={typed} pickText={(p) => p.street || p.label} />
          </div>
          <div className="three">
            <div className="fld"><label htmlFor="st-city">City{req}</label><input id="st-city" type="text" value={b.city} onChange={(e) => set("city", e.target.value)} /></div>
            <div className="fld">
              <label htmlFor="st-state">State{req}</label>
              <select id="st-state" value={b.state} onChange={(e) => set("state", e.target.value)}>
                <option value="" disabled>State</option>
                {Object.keys(STATES).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="fld"><label htmlFor="st-zip">ZIP</label><input id="st-zip" type="text" inputMode="numeric" value={b.zip} onChange={(e) => set("zip", e.target.value)} /></div>
          </div>
          <label className="check"><input type="checkbox" checked={b.show_address} onChange={(e) => set("show_address", e.target.checked)} /><span>Show my street address on my page</span></label>
        </div>
      )}

      {err && (
        <p className="err" role="alert">
          {err} {exists && <Link href={`/login?email=${encodeURIComponent(email)}&next=${encodeURIComponent("/dashboard/new")}`}>Log in</Link>}
        </p>
      )}
      <div className="st-btns">
        {i > 0 && !(hasAccount && needAccount && step === "service") && (
          <button type="button" className="b ghost" onClick={() => { setI(i - 1); setErr(""); }} disabled={busy}>Back</button>
        )}
        {step !== "service" && (
          <button className="b" type="submit" disabled={busy}>
            {busy ? (step === "password" ? "Creating…" : "Saving…") : step === "password" && !hasAccount ? "Create account" : "Next"}
          </button>
        )}
      </div>
    </form>
  );
}
