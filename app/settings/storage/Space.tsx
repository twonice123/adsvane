"use client";
import { useCallback, useEffect, useState } from "react";
import { clearDrafts, draftsOnDevice } from "@/lib/drafts";

function size(b: number) {
  if (b < 1024 * 1024) return `${Math.max(0, Math.round(b / 1024))} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

// Temporary files this site keeps on the device (not the account, posts or settings).
const CACHE_KEYS = ["gz-last-pick"];

async function cacheBytes() {
  let n = 0;
  try {
    if ("caches" in window) {
      for (const k of await caches.keys()) {
        const c = await caches.open(k);
        for (const r of await c.keys()) {
          const res = await c.match(r);
          if (res) n += (await res.clone().blob()).size;
        }
      }
    }
  } catch {}
  try {
    for (const k of CACHE_KEYS) n += (localStorage.getItem(k) || "").length * 2;
    for (let i = 0; i < sessionStorage.length; i++) n += (sessionStorage.getItem(sessionStorage.key(i) || "") || "").length * 2;
  } catch {}
  return n;
}

export default function Space() {
  const [used, setUsed] = useState<number | null>(null);
  const [quota, setQuota] = useState(0);
  const [cache, setCache] = useState(0);
  const [drafts, setDrafts] = useState({ count: 0, bytes: 0 });
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [est, c, d] = await Promise.all([navigator.storage?.estimate?.().catch(() => undefined), cacheBytes(), draftsOnDevice()]);
    setUsed(est?.usage ?? c + d.bytes);
    setQuota(est?.quota ?? 0);
    setCache(c);
    setDrafts(d);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function clearCache() {
    try {
      if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
      for (const k of CACHE_KEYS) localStorage.removeItem(k);
      sessionStorage.clear();
    } catch {}
    setMsg("Cache cleared.");
    load();
  }

  async function removeDrafts() {
    if (!sure) return setSure(true);
    await clearDrafts();
    setSure(false);
    setMsg("Drafts deleted.");
    load();
  }

  const pct = quota && used ? Math.min(100, Math.max(1.5, (used / quota) * 100)) : 0;
  return (
    <>
      <div style={{ margin: "14px 4px 18px" }}>
        <b>Goozio data on this device</b>
        <p style={{ fontSize: 30, fontWeight: 800, margin: "6px 0 0" }}>{used === null ? "Calculating…" : size(used)}</p>
        <div className="space-bar" aria-hidden="true">
          <i style={{ width: `${pct}%`, background: "var(--grad)" }} />
        </div>
        <div className="space-key">
          <span><i style={{ background: "#a067d6" }} />Goozio</span>
          {quota > 0 && <span><i style={{ background: "#eee8f5" }} />Available to Goozio: {size(Math.max(0, quota - (used || 0)))}</span>}
        </div>
      </div>
      <div className="sp-list">
        <div className="sp-sw-row">
          <span className="sp-txt"><b>Cache: {size(cache)}</b><small>Temporary files saved to load screens faster. Clearing them won&apos;t sign you out or remove your posts or settings.</small></span>
          <button type="button" className="sp-pill" onClick={clearCache}>Clear</button>
        </div>
        <div className="sp-sw-row" style={{ flexWrap: "wrap" }}>
          <span className="sp-txt"><b>Post drafts: {drafts.count ? `${drafts.count} · ${size(drafts.bytes)}` : "none"}</b><small>Unposted drafts saved on this device, with their photos and videos. Deleted drafts can&apos;t be recovered.</small></span>
          <button type="button" className="sp-pill" disabled={!drafts.count} onClick={removeDrafts} style={sure ? { background: "#e0453a" } : undefined}>{sure ? "Delete all?" : "Clear"}</button>
        </div>
      </div>
      {msg && <p className="sp-ok" role="status" style={{ margin: "12px 4px" }}>{msg}</p>}
      <p className="muted" style={{ margin: "12px 4px" }}>Goozio data also includes files the app needs to run, which can&apos;t be cleared here. Your account, posts and messages are stored safely online and are not affected.</p>
    </>
  );
}
