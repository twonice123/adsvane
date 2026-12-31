"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ARTICLES, FAQ, TOPICS, article, plain } from "@/lib/help";
import { Ic } from "@/app/settings/security/ui";

const CARDS = [
  { href: "/help/account-recovery", icon: "people", title: "Account recovery" },
  { href: "/help/safety-center", icon: "shield", title: "Safety center" },
  { href: "/support", icon: "help", title: "Support history" },
  { href: "/settings/security/alerts", icon: "bell", title: "Security alerts" },
  { href: "/settings/security/report", icon: "flag", title: "Report a problem" },
];

const ROW = (slug: string) => {
  const a = article(slug)!;
  return (
    <Link key={slug} className="hc-row" href={`/help/${slug}`}>
      <span>{a.title}{a.soon && <span className="sp-tag">Soon</span>}</span>
      <span className="sp-chev" aria-hidden="true">›</span>
    </Link>
  );
};

// Help Center home: search, quick cards, common questions and topics.
export default function HelpHome() {
  const router = useRouter();
  const back = () => (document.referrer.startsWith(location.origin) && history.length > 1 ? router.back() : router.push("/"));
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    if (!words.length) return null;
    return ARTICLES.map((a) => ({ a, t: plain(a).toLowerCase() }))
      .map(({ a, t }) => ({ a, n: words.filter((w) => t.includes(w)).length + (words.some((w) => a.title.toLowerCase().includes(w)) ? 2 : 0) }))
      .filter((x) => x.n >= words.length)
      .sort((x, y) => y.n - x.n)
      .map((x) => x.a);
  }, [q]);

  return (
    <div className="wrap narrow hc">
      <div className="sp-top">
        <button type="button" className="sp-back" onClick={back} aria-label="Back">‹</button>
      </div>
      <h1 className="hc-h1">How can we help?</h1>
      <form className="hc-search" role="search" onSubmit={(e) => e.preventDefault()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search help articles" aria-label="Search help articles" />
      </form>

      {found ? (
        <>
          <p className="sp-head">{found.length ? `${found.length} result${found.length > 1 ? "s" : ""}` : "No results"}</p>
          {found.length ? (
            <div className="sp-list">{found.map((a) => ROW(a.slug))}</div>
          ) : (
            <p className="muted hc-none">Try different words, or tap <b>Chat with us</b> and our team will help.</p>
          )}
        </>
      ) : (
        <>
          <div className="hc-cards">
            {CARDS.map((c) => (
              <Link key={c.href} href={c.href} className="hc-card">
                <span className="hc-cic"><Ic n={c.icon} /></span>
                <b>{c.title}</b>
              </Link>
            ))}
          </div>

          <h2 className="hc-h2">Frequently asked questions</h2>
          <div className="sp-list">{FAQ.map(ROW)}</div>

          <h2 className="hc-h2">Browse by topic</h2>
          <div className="sp-list">
            {TOPICS.map((t) => {
              const list = ARTICLES.filter((a) => a.topic === t.id);
              const on = open === t.id;
              return (
                <div key={t.id} className={on ? "hc-topic on" : "hc-topic"}>
                  <button type="button" className="sp-row" aria-expanded={on} onClick={() => setOpen(on ? null : t.id)}>
                    <span className="sp-ic"><Ic n={t.icon} /></span>
                    <span className="sp-txt"><b>{t.title}</b><small>{list.length} article{list.length > 1 ? "s" : ""}</small></span>
                    <span className="sp-chev hc-chev" aria-hidden="true">›</span>
                  </button>
                  {on && <div className="hc-sub">{list.map((a) => ROW(a.slug))}</div>}
                </div>
              );
            })}
          </div>

          <h2 className="hc-h2">Policies</h2>
          <div className="hc-pol">
            <Link href="/terms">Terms of Service</Link>
            <Link href="/guidelines">Community Guidelines</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/live-policy">Live Policy</Link>
            <Link href="/copyright">Copyright Policy</Link>
          </div>
        </>
      )}
      <div className="hc-pad" />
      <div className="hc-dock">
        <Link className="hc-chat" href="/support">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H9l-4.5 3.5V18H4a2 2 0 01-2-2V6a2 2 0 012-2z" /></svg>
          Chat with us
        </Link>
      </div>
    </div>
  );
}
