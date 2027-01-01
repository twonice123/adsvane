"use client";

import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";

export type Watcher = { user_id: string; name: string; pic: string | null; link: string };

// The host taps the viewer count: a see-through panel over the live with everyone watching
// now (scrolls through any number), refreshed every 10 seconds. Block makes that person
// leave the live and stops them seeing this host's lives.
export default function Viewers({ liveId, count, onClose, demo }: { liveId: string | null; count: number; onClose: () => void; demo?: Watcher[] }) {
  const [list, setList] = useState<Watcher[] | null>(demo ?? null);
  const [ask, setAsk] = useState<Watcher | null>(null);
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
                <a href={w.link} target="_blank" rel="noreferrer">
                  {w.pic ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.pic} alt="" loading="lazy" />
                  ) : (
                    <i aria-hidden="true">{(w.name || "?").slice(0, 1).toUpperCase()}</i>
                  )}
                  <b>{w.name}</b>
                </a>
                <button type="button" className="lv-vw-block" onClick={() => setAsk(w)}>Block</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {ask && (
        <div className="lv-vw-ask" role="alertdialog" aria-label={`Block ${ask.name}?`}>
          <h3>Block {ask.name}?</h3>
          <p>They leave your live right away and can&apos;t see your lives any more.</p>
          <button type="button" className="bad" onClick={() => block(ask)}>Block</button>
          <button type="button" onClick={() => setAsk(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
