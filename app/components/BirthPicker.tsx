"use client";
import { MONTHS } from "@/lib/birth";

export type Birth = { m: string; d: string; y: string };

// Month, Day, Year boxes (works the same in every country and on every phone).
export default function BirthPicker({ value, onChange, idPrefix = "dob", autoFocus }: { value: Birth; onChange: (v: Birth) => void; idPrefix?: string; autoFocus?: boolean }) {
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 110 }, (_, k) => String(thisYear - k));
  const days = Array.from({ length: 31 }, (_, k) => String(k + 1));
  const set = (k: keyof Birth, v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="dob" role="group" aria-label="Date of birth">
      <select id={`${idPrefix}-m`} aria-label="Month" autoFocus={autoFocus} value={value.m} onChange={(e) => set("m", e.target.value)}>
        <option value="">Month</option>
        {MONTHS.map((n, k) => <option key={n} value={String(k + 1)}>{n}</option>)}
      </select>
      <select id={`${idPrefix}-d`} aria-label="Day" value={value.d} onChange={(e) => set("d", e.target.value)}>
        <option value="">Day</option>
        {days.map((d) => <option key={d} value={d}>{d}</option>)}
      </select>
      <select id={`${idPrefix}-y`} aria-label="Year" value={value.y} onChange={(e) => set("y", e.target.value)}>
        <option value="">Year</option>
        {years.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}

// "Is this correct?" before a date of birth is saved (it can't be changed later).
export function ConfirmBirth({ text, onYes, onEdit, busy }: { text: string; onYes: () => void; onEdit: () => void; busy?: boolean }) {
  return (
    <div className="dob-ok" role="alertdialog" aria-label="Confirm your date of birth">
      <b>Is this your correct date of birth?</b>
      <span className="dob-ok-d">{text}</span>
      <small>It can&apos;t be changed after you continue.</small>
      <div className="dob-ok-btns">
        <button type="button" className="b ghost" onClick={onEdit} disabled={busy}>Edit</button>
        <button type="button" className="b" onClick={onYes} disabled={busy}>{busy ? "Saving…" : "Yes, continue"}</button>
      </div>
    </div>
  );
}
