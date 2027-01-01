"use client";
import { useEffect, useState } from "react";
import { setKeepLogin } from "@/lib/supabase/client";
import { setMinors } from "./actions";
import { Ic } from "./ui";

function Switch({ on, label, busy, onClick }: { on: boolean; label: string; busy?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`sw ${on ? "on" : ""}`} disabled={busy} onClick={onClick}>
      <span />
    </button>
  );
}

// Save login info: stay logged in on this device, or forget the login when the browser closes.
export function SaveLogin() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(!/(?:^|;\s*)gz_keep=0/.test(document.cookie)), []);
  return (
    <div className="sp-row">
      <span className="sp-ic"><Ic n="save" /></span>
      <span className="sp-txt">
        <b>Remember this device</b>
        <small>{on ? "On: your session stays active on this device." : "Off: your session ends when the browser is closed. You must sign in again on this device."}</small>
      </span>
      <Switch on={on} label="Remember this device" onClick={() => { setKeepLogin(!on); setOn(!on); }} />
    </div>
  );
}

// Who can see my content: adults only (default), or also people under 18.
export function Minors({ start }: { start: boolean }) {
  const [on, setOn] = useState(start);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function flip() {
    setBusy(true);
    setErr("");
    const r = await setMinors(!on).catch(() => ({ error: "Couldn't save. Please try again." }));
    setBusy(false);
    if (r.error) return setErr(r.error);
    setOn(!on);
  }
  return (
    <div className="sp-row" style={{ flexWrap: "wrap" }}>
      <span className="sp-ic"><Ic n="eye" /></span>
      <span className="sp-txt">
        <b>Allow viewers under 18</b>
        <small>{on ? "On: your posts, videos and Quick posts are visible to all age groups." : "Off (default): your content is restricted to users aged 18 and over. Enable only if your content is suitable for minors."}</small>
      </span>
      <Switch on={on} busy={busy} label="Allow viewers under 18" onClick={flip} />
      {err && <p className="err" role="alert" style={{ width: "100%", margin: "6px 0 0" }}>{err}</p>}
    </div>
  );
}
