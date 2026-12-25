import QRCode from "qrcode";
import { siteUrl } from "@/lib/data";
import { Logo } from "./Logo";
import MemberButtons, { type MemberInfo } from "./MemberButtons";

// The top of a personal account's page, laid out like a business profile:
// picture and numbers, then name and bio, then the buttons.
export default async function MemberTop({ m, isOwner, stats }: { m: MemberInfo; isOwner: boolean; stats: { n: number; label: string; href: string }[] }) {
  const profileUrl = `${siteUrl()}/u/${m.id}`;
  const qr = await QRCode.toString(profileUrl, { type: "svg", margin: 1, color: { dark: "#0d0b12", light: "#ffffff" } });
  return (
    <div className="igp nocover">
      <div className="igp-row">
        <div className="igp-pic"><Logo name={m.name} url={m.avatar_url} size="xl" focus={m.avatar_focus} /></div>
        <ul className="igp-stats">
          {stats.map((s) => (
            <li key={s.label}>
              <a href={s.href}><b>{s.n}</b><span>{s.label}</span></a>
            </li>
          ))}
        </ul>
      </div>
      <div className="igp-info">
        <h1>{m.name}</h1>
        <p className="igp-cat">Personal account</p>
        {m.bio ? (
          <p className="igp-bio">{m.bio}</p>
        ) : (
          isOwner && <p className="igp-bio muted">Add a bio so people know who you are. Tap Edit profile.</p>
        )}
      </div>
      <MemberButtons m={m} isOwner={isOwner} profileUrl={profileUrl} qr={qr} />
    </div>
  );
}
