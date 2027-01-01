"use client";
import { useState } from "react";
import BirthPicker, { ConfirmBirth, type Birth } from "@/app/components/BirthPicker";
import { MIN_AGE, ageOn, birthFormatError, showBirth, toIso } from "@/lib/birth";
import { saveBirthDate } from "@/app/settings/birth-actions";

export default function BirthForm({ next }: { next: string }) {
  const [dob, setDob] = useState<Birth>({ m: "", d: "", y: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dob.m || !dob.d || !dob.y) return setErr("Select your month, day and year of birth.");
    const iso = toIso(dob.y, dob.m, dob.d);
    if (!iso) return setErr("That date doesn't exist. Check the day and month.");
    const bad = birthFormatError(iso);
    if (bad) return setErr(bad);
    setAsk(iso);
  }

  async function save(iso: string) {
    setBusy(true);
    const r = await saveBirthDate(iso).catch(() => ({ error: "Couldn't save. Please try again." }) as { error?: string; disabled?: true });
    if (r.error) {
      setBusy(false);
      return setErr(r.error);
    }
    window.location.assign(r.disabled ? "/disabled" : next);
  }

  return (
    <form onSubmit={submit} noValidate className="st">
      <h1>What&apos;s your date of birth?</h1>
      <p className="sub">To keep Goozio safe, every account now needs a date of birth. You must be at least {MIN_AGE} years old.</p>
      <div className="fld">
        <label htmlFor="dob-m">Date of birth<span className="req" aria-hidden="true"> *</span></label>
        <BirthPicker value={dob} onChange={(v) => { setErr(""); setAsk(""); setDob(v); }} autoFocus />
        <small className="muted">Your date of birth is private and is not shown on your profile. It can&apos;t be changed later, so make sure it&apos;s correct.</small>
      </div>
      {ask && <ConfirmBirth text={`${showBirth(ask)} (${ageOn(ask)} years old)`} busy={busy} onEdit={() => setAsk("")} onYes={() => save(ask)} />}
      {err && <p className="err" role="alert">{err}</p>}
      {!ask && (
        <div className="st-btns">
          <button className="b" type="submit" disabled={busy}>Continue</button>
        </div>
      )}
    </form>
  );
}
