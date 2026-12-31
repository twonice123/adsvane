import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, article } from "@/lib/help";
import Rich from "../Rich";
import Helpful from "../Helpful";

export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const a = article((await params).slug);
  return a ? { title: `${a.title} · Help Center`, description: a.sum } : {};
}

// One Help Center article: Jump to a section, steps, Was this helpful?, Need more help?
export default async function HelpArticle({ params }: { params: Promise<{ slug: string }> }) {
  const a = article((await params).slug);
  if (!a) notFound();
  return (
    <article className="wrap narrow hc hc-art">
      <div className="sp-top">
        <Link className="sp-back" href="/help" aria-label="Back to Help Center">‹</Link>
      </div>
      <h1 className="hc-h1">{a.title}</h1>
      {a.sections.length > 1 && (
        <nav className="hc-jump" aria-label="Jump to a section">
          <b>Jump to a section</b>
          <div>{a.sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.h}</a>)}</div>
        </nav>
      )}
      {a.sections.map((s) => (
        <section key={s.id} id={s.id} className="hc-sec">
          <h2>{s.h}</h2>
          {s.body.map((b, i) =>
            "p" in b ? <p key={i}><Rich t={b.p} /></p>
            : "tip" in b ? <p key={i} className="hc-tip"><Rich t={b.tip} /></p>
            : "steps" in b ? <ol key={i}>{b.steps.map((x, j) => <li key={j}><Rich t={x} /></li>)}</ol>
            : <ul key={i}>{b.list.map((x, j) => <li key={j}><Rich t={x} /></li>)}</ul>,
          )}
        </section>
      ))}
      <Helpful slug={a.slug} />
      <div className="hc-pad" />
      <div className="hc-dock">
        <Link className="hc-chat" href="/support">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H9l-4.5 3.5V18H4a2 2 0 01-2-2V6a2 2 0 012-2z" /></svg>
          Need more help?
        </Link>
      </div>
    </article>
  );
}
