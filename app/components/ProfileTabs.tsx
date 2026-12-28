"use client";
import { useEffect, useState } from "react";

export type PTab = { key: string; label: string; icon?: React.ReactNode };

// Which business-page tab is showing. Only the chosen tab's content shows (#ptb data-tab).
export function useHashTab(keys: string[]) {
  const [on, setOn] = useState(keys[0]);
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (keys.includes(h)) setOn(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    document.getElementById("ptb")?.setAttribute("data-tab", on);
  }, [on]);
  const pick = (k: string) => {
    setOn(k);
    history.replaceState(null, "", `${location.pathname}${location.search}#${k}`);
  };
  return [on, pick] as const;
}

// Round icon tabs for the one-row button bar on business pages.
export function TabIcons({ tabs, on, pick }: { tabs: PTab[]; on: string; pick: (k: string) => void }) {
  return (
    <>
      {tabs.map((t) => (
        <a
          key={t.key}
          href={`#${t.key}`}
          role="tab"
          aria-selected={on === t.key}
          aria-label={t.label}
          className={`mp-r${on === t.key ? " on" : ""}`}
          onClick={(e) => {
            e.preventDefault();
            pick(t.key);
          }}
        >
          {t.icon}
        </a>
      ))}
    </>
  );
}
