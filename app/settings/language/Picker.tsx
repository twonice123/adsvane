"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LANGUAGES } from "@/lib/languages";
import { setLanguage } from "@/lib/prefs";

// App language: every screen is translated automatically into the chosen language.
export default function Picker({ start }: { start: string }) {
  const [pick, setPick] = useState(start);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? LANGUAGES.filter((l) => l.name.toLowerCase().includes(t) || l.en.toLowerCase().includes(t)) : LANGUAGES;
  }, [q]);
  return (
    <div className="wrap narrow dwrap">
      <div className="lang-top">
        <Link href="/settings">Cancel</Link>
        <h1>App language</h1>
        <button
          type="button"
          disabled={pick === start}
          onClick={() => {
            setLanguage(pick);
            location.href = "/settings";
          }}
        >
          Done
        </button>
      </div>
      <p className="sp-intro" style={{ margin: "0 4px 12px" }}>Goozio will show every screen in the language you choose. Translations are automatic, so some words may not be exact.</p>
      <input className="lang-search" type="search" placeholder="Search languages" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search languages" />
      <div className="sp-list notranslate" translate="no">
        {list.map((l) => (
          <label key={l.code} className="lang-row">
            <span lang={l.code}>
              {l.name}
              {l.name !== l.en && <small>{l.en}</small>}
            </span>
            <input type="radio" name="lang" checked={pick === l.code} onChange={() => setPick(l.code)} aria-label={l.en} />
          </label>
        ))}
        {!list.length && <p className="muted" style={{ padding: 16, margin: 0 }}>No languages match your search.</p>}
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
