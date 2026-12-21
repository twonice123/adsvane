"use client";
import { useState } from "react";
import { acceptInvite } from "@/app/settings/security/actions";

export default function Accept({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true);
    setErr("");
    const r = await acceptInvite(token).catch(() => ({ error: "Couldn't accept. Please try again." }) as { error?: string; id?: string });
    if (r.id) return window.location.assign(`/dashboard/${r.id}`);
    setBusy(false);
    setErr(r.error || "Please try again.");
  }
  return (
    <>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="btns">
        <button type="button" className="b" onClick={go} disabled={busy}>{busy ? "Accepting…" : "Accept invitation"}</button>
        <a className="b ghost" href="/">Decline</a>
      </div>
    </>
  );
}
