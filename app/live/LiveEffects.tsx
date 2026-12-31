"use client";

import { useState } from "react";
import { FILTERS, GROUPS, fxPreview, type FxGroup } from "@/lib/camfx";

// Effects while live: the same filters as the Goozio camera (beauty, color, fun faces,
// backgrounds) plus Hide face. Viewers see the effect too, because the filtered picture
// is what gets sent.
export default function LiveEffects({ sel, state, onPick, onClose }: { sel: string; state: "" | "loading" | "failed"; onPick: (id: string) => void; onClose: () => void }) {
  const [group, setGroup] = useState<FxGroup | "all">("all");
  const groups = group === "all" ? (["hide", "beauty", "fun", "color", "bg", "hair", "business"] as const) : [group];
  return (
    <div className="gz-sheet-back lv-fx-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="gz-sheet" role="dialog" aria-label="Effects">
        <div className="gz-grab" />
        <div className="gz-sheet-top">
          <b>Effects</b>
          <button type="button" onClick={onClose}>Done</button>
        </div>
        {state === "loading" && <p className="lv-fx-note">Getting the effect ready…</p>}
        {state === "failed" && <p className="lv-fx-note">This effect doesn&apos;t work on this phone. Try another one.</p>}
        {sel !== "normal" && (
          <button type="button" className="lv-fx-off" onClick={() => onPick("normal")}>Remove effect</button>
        )}
        <div className="gz-tabs" role="tablist">
          {GROUPS.map((g) => (
            <button type="button" role="tab" key={g.id} aria-selected={group === g.id} className={group === g.id ? "on" : ""} onClick={() => setGroup(g.id)}>
              {g.name}
            </button>
          ))}
        </div>
        {groups.map((g) => (
          <section key={g}>
            <h3>{g === "business" ? "Made for your business" : GROUPS.find((x) => x.id === g)?.name}</h3>
            <div className="gz-grid">
              {FILTERS.filter((f) => f.group === g).map((f) => (
                <button type="button" key={f.id} className={`gz-card big${f.id === sel ? " on" : ""}`} onClick={() => onPick(f.id)} aria-pressed={f.id === sel}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <i><img src={fxPreview(f.id)} alt="" loading="lazy" /></i>
                  <b>{f.name}</b>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export const FxI = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="9" cy="10" r="1.4" fill="currentColor" />
    <circle cx="15" cy="10" r="1.4" fill="currentColor" />
    <path d="M8.5 14.5c1.8 2 5.2 2 7 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M18.5 2.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="currentColor" />
  </svg>
);
