"use client";

import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { Sheet } from "./LiveStage";

export type Watcher = { user_id: string; name: string; pic: string | null; link: string };

// The host taps the viewer count: who is watching right now, refreshed every 10 seconds.
export default function Viewers({ liveId, count, onClose, demo }: { liveId: string | null; count: number; onClose: () => void; demo?: Watcher[] }) {
  const [list, setList] = useState<Watcher[] | null>(demo ?? null);
  useEffect(() => {
    if (demo || !liveId) return;
    const sb = browserClient();
    const load = () =>
      sb.rpc("live_watchers", { p_live: liveId }).then(({ data }: { data: unknown }) => setList(((data as Watcher[] | null) ?? [])));
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [liveId, demo]);
  const n = list ? list.length : count;
  return (
    <Sheet onClose={onClose}>
      <h3>Viewers</h3>
      <p className="muted">{n === 1 ? "1 person is watching now" : `${n} people are watching now`}</p>
      {list === null && <p className="muted">Loading…</p>}
      {list && list.length === 0 && <p className="muted lv-vw-none">No one is watching yet. Share your live so people can join.</p>}
      {list && list.length > 0 && (
        <ul className="lv-vw">
          {list.map((w) => (
            <li key={w.user_id}>
              <a href={w.link} target="_blank" rel="noreferrer">
                {w.pic ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={w.pic} alt="" />
                ) : (
                  <i aria-hidden="true">{(w.name || "?").slice(0, 1).toUpperCase()}</i>
                )}
                <b>{w.name}</b>
                <span className="lv-vw-dot" aria-label="Watching now" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
