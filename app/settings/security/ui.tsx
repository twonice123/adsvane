import Link from "next/link";

// Small line icons for Settings > Security and privacy.
const P: Record<string, React.ReactNode> = {
  shield: <><path d="M12 3l8 3v6c0 5-3.4 8.3-8 9-4.6-.7-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  bell: <><path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 118 0v2.5" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3" /></>,
  save: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M5 20h14" /></>,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.6" /><path d="M16.5 14.6c2.6.2 4.3 1.9 5 4.9" /></>,
  share: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.6 0 3 .5 4.1 1.4" /><path d="M18 14v6M15 17h6" /></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 10" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 6.5l8.5 6.5 8.5-6.5" /></>,
  computer: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  tablet: <><rect x="4.5" y="2.5" width="15" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  app: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 3.8 5.7 3.8 9s-1.2 6.3-3.8 9c-2.6-2.7-3.8-5.7-3.8-9S9.4 5.7 12 3z" /></>,
  a11y: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="7.6" r="1.3" /><path d="M7.5 10.2l4.5 1 4.5-1M12 11.2v3.3l-2.3 3.8M12 14.5l2.3 3.8" /></>,
  contacts: <><circle cx="9.5" cy="8" r="3.5" /><path d="M3 20c.8-3.6 3.4-5.5 6.5-5.5 1.3 0 2.5.3 3.5 1" /><path d="M18 21s3.5-3 3.5-6a3.5 3.5 0 10-7 0c0 3 3.5 6 3.5 6z" /><circle cx="18" cy="15" r="1.1" /></>,
  data: <><path d="M12 3.5c3.5 4 6 7.2 6 10.2a6 6 0 01-12 0c0-3 2.5-6.2 6-10.2z" /><path d="M9 14.5l2-2 2 1.5 2-2.5" /></>,
  trash: <><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" /><path d="M10 11v5M14 11v5" /></>,
  help: <><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /><path d="M19 19c0 1.5-2 2.5-5 2.5" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5v.5" /></>,
  out: <><path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4" /><path d="M10 8l-4 4 4 4M6 12h10" /></>,
  text: <><path d="M4 7V5h11v2M9.5 5v14M7.5 19h4" /><path d="M14 12v-1.5h7V12M17.5 10.5V19M16 19h3" /></>,
  warn: <><path d="M12 3l9.5 17h-19z" /><path d="M12 10v4.5M12 17.5v.5" /></>,
};
export function Ic({ n }: { n: keyof typeof P | string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[n] ?? P.shield}
    </svg>
  );
}

export function Top({ title, back = "/settings/security", intro }: { title: string; back?: string; intro?: string }) {
  return (
    <>
      <div className="sp-top">
        <Link className="sp-back" href={back} aria-label="Back">‹</Link>
        <h1>{title}</h1>
      </div>
      {intro && <p className="sp-intro">{intro}</p>}
    </>
  );
}

export function Row({ href, icon, title, note, value, on, keep }: { href: string; icon: string; title: string; note?: string; value?: string; on?: boolean; keep?: boolean }) {
  return (
    <Link className="sp-row" href={href}>
      <span className="sp-ic"><Ic n={icon} /></span>
      <span className="sp-txt"><b>{title}</b>{note && <small>{note}</small>}</span>
      {value && <span className={`sp-val ${on ? "on" : ""}${keep ? " notranslate" : ""}`} translate={keep ? "no" : undefined}>{value}</span>}
      <span className="sp-chev" aria-hidden="true">›</span>
    </Link>
  );
}

export function Switch({ on, label, busy, onClick }: { on: boolean; label: string; busy?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`sw ${on ? "on" : ""}`} disabled={busy} onClick={onClick}>
      <span />
    </button>
  );
}
