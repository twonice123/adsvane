"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { changeEmail } from "../login/actions";
import { savePhone } from "./security/actions";
import { saveBizField, type BizField } from "./details-actions";

type Kind = "email" | "phone" | BizField;
type R = { ok?: string; error?: string };

const INPUT: Record<Kind, { type: string; mode?: "email" | "tel" | "url" | "text"; ph: string }> = {
  email: { type: "email", mode: "email", ph: "name@example.com" },
  phone: { type: "tel", mode: "tel", ph: "+1 555 123 4567" },
  name: { type: "text", mode: "text", ph: "Business name" },
  category: { type: "text", ph: "" },
  contact_email: { type: "email", mode: "email", ph: "contact@yourbusiness.com" },
  website: { type: "text", mode: "url", ph: "yourbusiness.com" },
};

// One tap-to-change row, like the account screens in other apps.
export default function EditRow({ kind, label, value, bizId, options, hint }: { kind: Kind; label: string; value: string; bizId?: string; options?: string[]; hint?: string }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(value);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<R>({});
  const inp = INPUT[kind];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    const fail = { error: "Couldn't save. Please try again." } as R;
    const r: R =
      kind === "email" ? await changeEmail(val).catch(() => fail)
      : kind === "phone" && !bizId ? await savePhone(val).catch(() => fail)
      : await saveBizField(bizId || "", kind as BizField, val).catch(() => fail);
    setBusy(false);
    if (r.error) return setMsg(r);
    setMsg(kind === "email" ? r : {});
    setEdit(false);
    router.refresh();
  }

  if (!edit)
    return (
      <>
        <button type="button" className="sp-row ed-row" onClick={() => { setVal(value); setEdit(true); setMsg({}); }}>
          <span className="sp-txt"><b>{label}</b></span>
          <span className={`ed-val ${value ? "" : "empty"}`}>{value || "Add"}</span>
          <span className="sp-chev" aria-hidden="true">›</span>
        </button>
        {msg.ok && <p className="ok ed-msg" role="status">{msg.ok}</p>}
      </>
    );

  return (
    <form className="sp-form" onSubmit={save} noValidate>
      <div className="fld">
        <label htmlFor={`ed-${kind}`}>{label}</label>
        {options ? (
          <select id={`ed-${kind}`} value={val} onChange={(e) => setVal(e.target.value)} autoFocus>
            {!options.includes(val) && <option value={val}>{val || "Select"}</option>}
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <input id={`ed-${kind}`} type={inp.type} inputMode={inp.mode} autoCapitalize={kind === "name" ? "words" : "none"} autoFocus value={val} placeholder={inp.ph} onChange={(e) => setVal(e.target.value)} />
        )}
        {hint && <p className="sp-note">{hint}</p>}
      </div>
      {msg.error && <p className="err" role="alert">{msg.error}</p>}
      <div className="btns">
        <button className="b" type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button className="b ghost" type="button" onClick={() => { setEdit(false); setMsg({}); }}>Cancel</button>
      </div>
    </form>
  );
}
