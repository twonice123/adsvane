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

export function Row({ href, icon, title, note, value, on }: { href: string; icon: string; title: string; note?: string; value?: string; on?: boolean }) {
  return (
    <Link className="sp-row" href={href}>
      <span className="sp-ic"><Ic n={icon} /></span>
      <span className="sp-txt"><b>{title}</b>{note && <small>{note}</small>}</span>
      {value && <span className={`sp-val ${on ? "on" : ""}`}>{value}</span>}
      <span className="sp-chev" aria-hidden="true">›</span>
    </Link>
  );
}
