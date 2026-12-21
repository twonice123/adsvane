"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Device } from "@/lib/security";
import { deviceName, loginMethod, when } from "@/lib/device";
import { removeDevices } from "../actions";
import { Ic } from "../ui";
import { useBackClose } from "@/lib/useBackClose";

function Card({ d, onRemove }: { d: Device; onRemove?: () => void }) {
  const n = deviceName(d.user_agent);
  return (
    <div className="sp-row" style={{ alignItems: "flex-start" }}>
      <span className="sp-ic"><Ic n={n.kind} /></span>
      <span className="sp-txt">
        <b>{n.name}</b>
        <small>{loginMethod(d.method)}</small>
        <small>{d.current ? `Since ${when(d.created_at)}` : `Last active ${when(d.last_active)}`}</small>
      </span>
      {onRemove && <button type="button" className="b ghost" style={{ padding: "7px 14px", flex: "none" }} onClick={onRemove}>Remove</button>}
    </div>
  );
}

export default function DeviceList({ devices }: { devices: Device[] }) {
  const router = useRouter();
  const [ask, setAsk] = useState<Device | "all" | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  useBackClose(!!ask, () => !busy && setAsk(null));
  const current = devices.find((d) => d.current);
  const others = devices.filter((d) => !d.current);

  async function go() {
    if (!ask) return;
    setBusy(true);
    setMsg({});
    const r = await removeDevices(ask === "all" ? null : ask.id).catch(() => ({ error: "Couldn't remove. Please try again." }) as { error?: string; removed?: number });
    setBusy(false);
    setAsk(null);
    if (r.error) return setMsg({ err: r.error });
    setMsg({ ok: ask === "all" ? "You're logged out everywhere else." : "Device removed. It's logged out now." });
    router.refresh();
  }

  return (
    <>
      <p className="sp-head">Current device</p>
      <div className="sp-list">{current ? <Card d={current} /> : <div className="sp-row"><span className="sp-txt"><b>This device</b></span></div>}</div>
      <p className="sp-head">Other devices you&apos;re logged in on</p>
      <div className="sp-list">
        {others.length === 0 ? (
          <div className="sp-row"><span className="sp-txt"><small>No other devices. Only this one is logged in.</small></span></div>
        ) : (
          others.map((d) => <Card key={d.id} d={d} onRemove={() => { setMsg({}); setAsk(d); }} />)
        )}
      </div>
      {others.length > 1 && <button type="button" className="b ghost" style={{ width: "100%", marginTop: 12 }} onClick={() => { setMsg({}); setAsk("all"); }}>Log out of all other devices</button>}
      {msg.ok && <p className="okline" role="status" style={{ marginTop: 12 }}>{msg.ok}</p>}
      {msg.err && <p className="err" role="alert" style={{ marginTop: 12 }}>{msg.err}</p>}
      {ask && (
        <div className="cf-back" role="dialog" aria-modal="true" aria-labelledby="rm-t" onClick={(e) => e.target === e.currentTarget && !busy && setAsk(null)}>
          <div className="cf-box">
            <h2 id="rm-t">{ask === "all" ? "Log out of all other devices?" : `Remove ${deviceName(ask.user_agent).name}?`}</h2>
            <p>{ask === "all" ? "Every other phone and computer will be logged out. This device stays logged in." : "That device will be logged out. Whoever uses it will need your password to log in again."}</p>
            <div className="cf-btns">
              <button type="button" className="b ghost" onClick={() => setAsk(null)} disabled={busy}>Cancel</button>
              <button type="button" className="b" onClick={go} disabled={busy}>{busy ? "Removing…" : ask === "all" ? "Log out others" : "Remove"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
