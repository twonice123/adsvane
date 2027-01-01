"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import BirthPicker, { ConfirmBirth, type Birth } from "@/app/components/BirthPicker";
import { ageOn, birthFormatError, showBirth, toIso } from "@/lib/birth";
import { saveBirthDate } from "./birth-actions";

// Date of birth row in Personal details. Saved once; corrections go through Help & support.
export default function BirthRow({ value }: { value: string }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [open, setOpen] = useState(false);
  const [dob, setDob] = useState<Birth>({ m: "", d: "", y: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState("");

  if (value)
    return (
      <>
        <button type="button" className="sp-row ed-row" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="sp-txt"><b>Date of birth</b></span>
          <span className="ed-val">{showBirth(value)}</span>
          <span className="sp-chev" aria-hidden="true">›</span>
        </button>
        {open && <p className="sp-note ed-msg">Your date of birth can&apos;t be changed here. If it&apos;s wrong, <Link href="/support">contact Help &amp; support</Link>.</p>}
      </>
    );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!dob.m || !dob.d || !dob.y) return setErr("Select your month, day and year of birth.");
    const iso = toIso(dob.y, dob.m, dob.d);
    if (!iso) return setErr("That date doesn't exist. Check the day and month.");
    const bad = birthFormatError(iso);
    if (bad) return setErr(bad);
    setAsk(iso);
  }

  async function confirm(iso: string) {
    setBusy(true);
    const r = await saveBirthDate(iso).catch(() => ({ error: "Couldn't save. Please try again." }) as { error?: string; disabled?: true });
    setBusy(false);
    if (r.error) return setErr(r.error);
    if (r.disabled) return window.location.assign("/disabled");
    setEdit(false);
    router.refresh();
  }

  if (!edit)
    return (
      <button type="button" className="sp-row ed-row" onClick={() => { setEdit(true); setErr(""); }}>
        <span className="sp-txt"><b>Date of birth</b></span>
        <span className="ed-val empty">Add</span>
        <span className="sp-chev" aria-hidden="true">›</span>
      </button>
    );

  return (
    <form className="sp-form" onSubmit={save} noValidate>
      <div className="fld">
        <label htmlFor="pd-dob-m">Date of birth</label>
        <BirthPicker idPrefix="pd-dob" value={dob} onChange={(v) => { setErr(""); setAsk(""); setDob(v); }} autoFocus />
        <p className="sp-note">It can&apos;t be changed after you save it, so make sure it&apos;s correct.</p>
      </div>
      {ask && <ConfirmBirth text={`${showBirth(ask)} (${ageOn(ask)} years old)`} busy={busy} onEdit={() => setAsk("")} onYes={() => confirm(ask)} />}
      {err && <p className="err" role="alert">{err}</p>}
      {!ask && (
        <div className="btns">
          <button className="b" type="submit" disabled={busy}>Save</button>
          <button className="b ghost" type="button" onClick={() => { setEdit(false); setErr(""); }}>Cancel</button>
        </div>
      )}
    </form>
  );
}
