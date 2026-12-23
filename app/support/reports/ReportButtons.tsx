"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { handleReport } from "@/app/report-actions";

// Remove / keep / restore, for support staff on the Reports page.
export default function ReportButtons({ id, status, gone }: { id: string; status: string; gone: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  async function act(a: "remove" | "keep" | "restore" | "reopen") {
    if (a === "remove" && !confirmRemove()) return;
    setBusy(a);
    setErr("");
    const r = await handleReport(id, a);
    setBusy("");
    if (r.error) return setErr(r.error);
    router.refresh();
  }
  // A plain two-step tap instead of a browser pop-up.
  const [sure, setSure] = useState(false);
  function confirmRemove() {
    if (sure) return true;
    setSure(true);
    return false;
  }
  return (
    <div>
      <div className="btns">
        {status === "open" && !gone && (
          <button type="button" className="b danger" disabled={!!busy} onClick={() => act("remove")}>{busy === "remove" ? "Removing…" : sure ? "Tap again to remove" : "Remove content"}</button>
        )}
        {status === "open" && (
          <button type="button" className="b ghost" disabled={!!busy} onClick={() => act("keep")}>{busy === "keep" ? "Saving…" : "Keep it up"}</button>
        )}
        {status === "kept" && (
          <button type="button" className="b ghost" disabled={!!busy} onClick={() => act("reopen")}>{busy === "reopen" ? "Reopening…" : "Reopen (second review)"}</button>
        )}
        {status === "removed" && (
          <button type="button" className="b ghost" disabled={!!busy} onClick={() => act("restore")}>{busy === "restore" ? "Restoring…" : "Restore (counter-notice)"}</button>
        )}
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
