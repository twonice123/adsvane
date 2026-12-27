import Link from "next/link";

// A friendly empty tab: round icon, short title, one line, optional button.
export default function MemberEmpty({ icon, title, text, cta }: { icon: React.ReactNode; title: string; text: string; cta?: { href: string; label: string } }) {
  return (
    <div className="mp-empty">
      <span className="mp-empty-ic" aria-hidden="true">{icon}</span>
      <b>{title}</b>
      <p>{text}</p>
      {cta && <Link className="mp-empty-b" href={cta.href}>{cta.label}</Link>}
    </div>
  );
}
