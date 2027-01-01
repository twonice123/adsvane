"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import BirthPicker, { type Birth } from "@/app/components/BirthPicker";
import { ageOn, showBirth, toIso } from "@/lib/birth";
import { restoreAccount } from "./age-actions";

// Staff view of a member's age status: date of birth, disabled or not, and Restore after an appeal.
export default function StaffAge({ uid, birth, disabled }: { uid: string; birth: string; disabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dob, setDob] = useState<Birth>(() => {
    const [y, m, d] = (birth || "--").split("-");
    return { y: y || "", m: m ? String(Number(m)) : "", d: d ? String(Number(d)) : "" };
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    const iso = toIso(dob.y, dob.m, dob.d);
    if (!iso) return setErr("Select a valid date.");
    setBusy(true);
    const r = await restoreAccount(uid, iso).catch(() => ({ error: "Please try again." }) as { ok?: true; error?: string });
    setBusy(false);
    if (r.error) return setErr(r.error);
    setOpen(false);
    router.refresh();
  }
  return (
    <div className={`card staff-age${disabled ? " off" : ""}`}>
      <div>
        <b>{disabled ? "🔒 Account disabled (under 18)" : "Account active"}</b>
        <small>Date of birth: {birth ? `${showBirth(birth)} (${ageOn(birth)})` : "not given yet"}</small>
      </div>
      {disabled && !open && <button type="button" className="b" onClick={() => setOpen(true)}>Restore account</button>}
      {open && (
        <div className="fld" style={{ marginTop: 10 }}>
          <label htmlFor="sa-m">Correct date of birth (from their ID)</label>
          <BirthPicker idPrefix="sa" value={dob} onChange={(v) => { setErr(""); setDob(v); }} />
          {err && <p className="err" role="alert">{err}</p>}
          <div className="btns">
            <button type="button" className="b" onClick={go} disabled={busy}>{busy ? "Restoring…" : "Save and restore"}</button>
            <button type="button" className="b ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
