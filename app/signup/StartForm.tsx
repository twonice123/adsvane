"use client";
import Link from "next/link";
import { useState } from "react";
import { useBackSteps } from "@/lib/useBackClose";
import { CAT_ORDER, CAT_TILES, catIcon, letterIcon, newTypeColor } from "@/app/components/catTiles";
import { createAccount } from "./actions";
import { startBusiness } from "@/app/dashboard/actions";
import { LocationAsk } from "@/app/find/SearchBox";
import BirthPicker, { ConfirmBirth, type Birth } from "@/app/components/BirthPicker";
import { MIN_AGE, ageOn, birthError, showBirth, toIso } from "@/lib/birth";

const noop = () => {};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Red star next to a label: this box must be filled in.
const req = <span className="req" aria-hidden="true"> *</span>;

type Step = "names" | "birthday" | "profile" | "password" | "type" | "service";

// Create an account, one short screen at a time:
// 1. email, first and last name, 2. date of birth, 3. profile name and phone number,
// 4. password, 5. Personal or Business, 6. pick your service.
// Then the profile picture screen (/dashboard/[id]/setup).
// Already logged in (/dashboard/new): only the profile name and the service.
export default function StartForm({ needAccount, initialName = "", chooseType = false, extraTypes = [] }: { needAccount: boolean; initialName?: string; chooseType?: boolean; extraTypes?: string[] }) {
  // "Other": they type their kind of business; it is saved as a new type with its own icon.
  const [other, setOther] = useState(false);
  const [otherText, setOtherText] = useState("");
  // Already gave a Profile name when creating the account? Don't ask for it again.
  // Where they are is asked on the last page (Complete your profile), for any country.
  // Everyone starts with a personal account; Settings → Switch to business asks for the service.
  // After the password they choose Personal or Business; only Business picks a service.
  const [kind, setKind] = useState<"" | "personal" | "business">("");
  // chooseType: just signed up (the page reloads once the login cookie is set), so start at Personal or Business.
  const steps: Step[] = needAccount
    ? ["names", "birthday", "profile", "password", "type", ...(kind === "personal" ? [] : (["service"] as Step[]))]
    : chooseType
      ? ["type", ...(kind === "personal" ? [] : ((initialName ? ["service"] : ["names", "service"]) as Step[]))]
      : initialName ? ["service"] : ["names", "service"];
  const [i, setI] = useState(0);
  const step = steps[i];
  // Phone Back goes to the previous step, not out of Create account.
  useBackSteps(i, (n) => { setI(n); setErr(""); });
  const [b, setB] = useState({ name: initialName, category: "" });
  const [email, setEmail] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState<Birth>({ m: "", d: "", y: "" });
  const [dobAsk, setDobAsk] = useState(false);
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [exists, setExists] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [hasAccount, setHasAccount] = useState(!needAccount);
  const set = (k: keyof typeof b, v: string | boolean) => { setErr(""); setB((x) => ({ ...x, [k]: v })); };
  const next = () => { setErr(""); setI((n) => Math.min(n + 1, steps.length - 1)); };

  async function finish(category: string) {
    setBusy(true);
    let r: Awaited<ReturnType<typeof startBusiness>>;
    try {
      r = await startBusiness({ name: b.name, category });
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
        return next();
      }
      if (!b.name.trim()) return setErr("Enter your profile name. This is the name customers see on your page.");
      return next();
    }
    if (step === "birthday") {
      if (!dob.m || !dob.d || !dob.y) return setErr("Select your month, day and year of birth.");
      const iso = toIso(dob.y, dob.m, dob.d);
      if (!iso) return setErr("That date doesn't exist. Check the day and month.");
      const bad = birthError(iso);
      if (bad) return setErr(bad);
      return setDobAsk(true);
    }
    if (step === "profile") {
      if (!b.name.trim()) return setErr("Enter your profile name. This is the name customers see on your page.");
      const d = phone.replace(/\D/g, "");
      if (!phone.trim()) return setErr("Enter your phone number.");
      if (!/^\s*(\+|00)/.test(phone)) return setErr("Include your country code, starting with + (e.g. +1 555 123 4567).");
      if (d.length < 7 || d.length > 15 || !/^\+?[\d\s().-]+$/.test(phone.trim())) return setErr("Enter a valid phone number with your country code, e.g. +1 555 123 4567.");
      return next();
    }
    if (step === "password") {
      if (hasAccount) return next();
      if (pw.length < 8) return setErr("Use at least 8 characters for your password.");
      setBusy(true);
      let r: Awaited<ReturnType<typeof createAccount>>;
      try {
        r = await createAccount(email, pw, "/me", { firstName: first, lastName: last, preferredName: b.name, phone, birthDate: toIso(dob.y, dob.m, dob.d) });
      } catch {
        r = { error: "We couldn't create your account. Please try again." };
      }
      setBusy(false);
      if (r.ok) {
        setHasAccount(true);
        next();
        // The account is made; a phone number already used by another account isn't saved.
        if (r.phoneError) setErr(r.phoneError);
        return;
      }
      if (r.confirm) return setConfirm(true);
      if (r.exists) setExists(true);
      return setErr(r.error || "Please try again.");
    }
    if (other) {
      const t = otherText.replace(/\s+/g, " ").trim();
      if (t.length < 2) return setErr("Type what kind of business it is.");
      return finish(t);
    }
    if (!b.category) return setErr("Pick what you do.");
    return finish(b.category);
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
    birthday: ["What's your date of birth?", `Goozio is for adults. You must be at least ${MIN_AGE} years old to create an account.`],
    profile: ["Your profile", "Add your profile name and phone number."],
    password: ["Create a password", "You'll use your email or phone number and this password to log in."],
    type: ["How will you use Goozio?", "Your account is ready. Pick one. You can switch later in Settings."],
    service: ["Select your service", "What do you do? Pick the one that fits you best."],
  };
  const [h, sub] = step === "service" && other ? ["Type your business", "Enter your business type, then tap Next to create your page."] : heads[step];

  return (
    <form onSubmit={submit} noValidate className="st">
      {steps.length > 1 && (
        <>
          <div className="st-bar" aria-hidden="true">
            {steps.map((_, k) => <span key={k} className={k <= i ? "on" : ""} />)}
          </div>
          <p className="st-step">Step {i + 1} of {steps.length}</p>
        </>
      )}
      {steps.length === 1 && !chooseType && <p className="st-step">Switch to business</p>}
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
          {!needAccount && (
            <div className="fld">
              <label htmlFor="st-name">Profile name{req}</label>
              <input id="st-name" type="text" maxLength={120} autoFocus value={b.name} onChange={(e) => set("name", e.target.value)} placeholder="Profile name" />
              <small className="muted">This is the name customers see on your page.</small>
            </div>
          )}
        </div>
      )}

      {step === "birthday" && (
        <div key="s-dob">
          <div className="fld">
            <label htmlFor="dob-m">Date of birth{req}</label>
            <BirthPicker value={dob} onChange={(v) => { setErr(""); setDobAsk(false); setDob(v); }} autoFocus />
            <small className="muted">Your date of birth is private and is not shown on your profile. It can&apos;t be changed later, so make sure it&apos;s correct.</small>
          </div>
          {dobAsk && (() => { const iso = toIso(dob.y, dob.m, dob.d); return <ConfirmBirth text={`${showBirth(iso)} (${ageOn(iso)} years old)`} onEdit={() => setDobAsk(false)} onYes={() => { setDobAsk(false); next(); }} />; })()}
        </div>
      )}

      {step === "profile" && (
        <div key="s1b">
          <div className="fld">
            <label htmlFor="st-name">Profile name{req}</label>
            <input id="st-name" type="text" maxLength={120} autoFocus value={b.name} onChange={(e) => set("name", e.target.value)} placeholder="Profile name" />
            <small className="muted">This is the name customers see on your page.</small>
          </div>
          <div className="fld">
            <label htmlFor="st-phone">Phone number{req}</label>
            <input id="st-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={phone} onChange={(e) => { setErr(""); setPhone(e.target.value); }} placeholder="+1 555 123 4567" />
            <small className="muted">Include your country code. Saved in Settings → Profile details. You can log in with it, and it helps keep your account secure.</small>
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

      {step === "type" && (needAccount || chooseType) && <LocationAsk ask onAllowed={noop} />}
      {step === "type" && (
        <div key="s-type" className="st-kind" role="radiogroup" aria-label="Account type">
          <button
            type="button"
            role="radio"
            aria-checked={kind === "personal"}
            className="st-kind-opt"
            disabled={busy}
            onClick={() => {
              setKind("personal");
              setBusy(true);
              // A full page load so the menu and bottom bar pick up the new login.
              window.location.assign("/me");
            }}
          >
            <span className="st-kind-ic" aria-hidden="true">👤</span>
            <span><b>Personal</b><small>Find local pros, follow, save and like posts.</small></span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={kind === "business"}
            className="st-kind-opt"
            disabled={busy}
            onClick={() => { setKind("business"); setErr(""); setI((n) => n + 1); }}
          >
            <span className="st-kind-ic" aria-hidden="true">💼</span>
            <span><b>Business</b><small>Get a business page, post your work and get customers.</small></span>
          </button>
        </div>
      )}

      {step === "service" && other && (
        <div key="s-other">
          <div className="fld">
            <label htmlFor="st-other">What type of business is it?{req}</label>
            <input id="st-other" type="text" maxLength={40} autoFocus value={otherText} onChange={(e) => { setErr(""); setOtherText(e.target.value); }} placeholder="Business type" />
            <small className="muted">Your business type will be added to Goozio.</small>
          </div>
        </div>
      )}

      {step === "service" && !other && (
        <div key="s3" className="lp-tiles st-tiles" role="radiogroup" aria-label="Select your service">
          {[...CAT_ORDER.filter((c) => c !== "Other"), ...extraTypes, "Other"].map((c) => {
            const t = CAT_TILES[c];
            if (!t)
              return (
                <button key={c} type="button" role="radio" aria-checked={b.category === c} className={`lp-tile${b.category === c ? " on" : ""}`} disabled={busy} onClick={() => { set("category", c); finish(c); }}>
                  <span className="lp-tile-ic" style={{ background: newTypeColor(c) }}>{letterIcon(c)}</span>
                  <span className="lp-tile-t">{c}</span>
                </button>
              );
            const on = b.category === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                className={`lp-tile${on ? " on" : ""}`}
                disabled={busy}
                onClick={() => {
                  if (c === "Other") return void (setErr(""), setOther(true));
                  set("category", c);
                  finish(c);
                }}
              >
                <span className="lp-tile-ic" style={{ background: t.color }}>{catIcon(t.icon)}</span>
                <span className="lp-tile-t">{c}</span>
              </button>
            );
          })}
        </div>
      )}

      {busy && step === "service" && <p className="muted" role="status">Creating your page…</p>}
      {busy && step === "type" && <p className="muted" role="status">Opening your profile…</p>}
      {err && (
        <p className="err" role="alert">
          {err} {exists && <Link href={`/login?email=${encodeURIComponent(email)}&next=${encodeURIComponent("/dashboard/new")}`}>Log in</Link>}
        </p>
      )}
      <div className="st-btns">
        {other && step === "service" ? (
          <button type="button" className="b ghost" onClick={() => { setOther(false); setErr(""); }} disabled={busy}>Back</button>
        ) : i > 0 && !(hasAccount && needAccount && step === "type") && !(step === "birthday" && dobAsk) && (
          <button type="button" className="b ghost" onClick={() => { setI(i - 1); setErr(""); }} disabled={busy}>Back</button>
        )}
        {other && step === "service" && (
          <button className="b" type="submit" disabled={busy}>{busy ? "Creating…" : "Next"}</button>
        )}
        {step !== "service" && step !== "type" && !(step === "birthday" && dobAsk) && (
          <button className="b" type="submit" disabled={busy}>
            {busy ? (step === "password" ? "Creating…" : "Saving…") : step === "password" && !hasAccount ? "Create account" : "Next"}
          </button>
        )}
      </div>
    </form>
  );
}
