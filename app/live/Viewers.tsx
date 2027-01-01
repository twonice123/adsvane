"use client";

import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";

export type Watcher = { user_id: string; name: string; pic: string | null; link: string };

// The host taps the viewer count: a see-through panel over the live with everyone watching
// now (scrolls through any number), refreshed every 10 seconds. Block makes that person
// leave the live and stops them seeing this host's lives. Tap a person to see View profile and Block.
export default function Viewers({ liveId, count, onClose, demo }: { liveId: string | null; count: number; onClose: () => void; demo?: Watcher[] }) {
  const [list, setList] = useState<Watcher[] | null>(demo ?? null);
  const [ask, setAsk0] = useState<Watcher | null>(null);
  const [sure, setSure] = useState(false);
  const setAsk = (w: Watcher | null) => {
    setSure(false);
    setAsk0(w);
  };
  const [gone, setGone] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (demo || !liveId) return;
    const sb = browserClient();
    const load = () => sb.rpc("live_watchers", { p_live: liveId }).then(({ data }: { data: unknown }) => setList((data as Watcher[] | null) ?? []));
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [liveId, demo]);
  const shown = (list ?? []).filter((w) => !gone.has(w.user_id));
  const n = list ? shown.length : count;

  async function block(w: Watcher) {
    setAsk(null);
    setGone((s) => new Set(s).add(w.user_id));
    if (liveId) await browserClient().rpc("live_block_viewer", { p_live: liveId, p_user: w.user_id });
  }

  return (
    <div className="lv-vw-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lv-vw-panel" role="dialog" aria-modal="true" aria-label="Viewers">
        <div className="lv-vw-top">
          <b>Viewers</b>
          <span>{n.toLocaleString()} watching now</span>
          <button type="button" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        </div>
        {list === null && <p className="lv-vw-none">Loading…</p>}
        {list && shown.length === 0 && <p className="lv-vw-none">No one is watching yet. Share your live so people can join.</p>}
        {shown.length > 0 && (
          <ul className="lv-vw">
            {shown.map((w) => (
              <li key={w.user_id}>
                <button type="button" className="lv-vw-row" onClick={() => setAsk(w)}>
                  {w.pic ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.pic} alt="" loading="lazy" />
                  ) : (
                    <i aria-hidden="true">{(w.name || "?").slice(0, 1).toUpperCase()}</i>
                  )}
                  <b>{w.name}</b>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {ask && (
        <div className="lv-vw-ask" role="dialog" aria-label={ask.name}>
          {ask.pic ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ask.pic} alt="" />
          ) : (
            <i aria-hidden="true">{(ask.name || "?").slice(0, 1).toUpperCase()}</i>
          )}
          <h3>{ask.name}</h3>
          {sure ? (
            <>
              <p>They leave your live right away and can&apos;t see your lives any more.</p>
              <button type="button" className="bad" onClick={() => block(ask)}>Block</button>
              <button type="button" onClick={() => setSure(false)}>Cancel</button>
            </>
          ) : (
            <>
              <a href={ask.link} target="_blank" rel="noreferrer">View profile</a>
              <button type="button" className="warn" onClick={() => setSure(true)}>Block</button>
              <button type="button" onClick={() => setAsk(null)}>Cancel</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
