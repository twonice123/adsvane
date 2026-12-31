import Link from "next/link";
import { short } from "@/lib/live";

export type LiveCard = { id: string; host_name: string; host_pic: string | null; viewer_count: number };

// "Live now" at the top of Explore: round pictures with a colored ring and a LIVE tag.
export function LiveNowRow({ lives }: { lives: LiveCard[] }) {
  if (!lives.length) return null;
  return (
    <section className="lv-now" aria-label="Live now">
      <h2>Live now</h2>
      <div className="lv-now-row">
        {lives.map((l) => (
          <Link key={l.id} href={`/live/${l.id}`} className="lv-now-item">
            <span className="lv-now-ring">
              <span className="lv-pic" style={{ width: 66, height: 66, fontSize: 26 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {l.host_pic ? <img src={l.host_pic} alt="" /> : (l.host_name.trim()[0] || "G").toUpperCase()}
              </span>
              <span className="lv-tag sm">LIVE</span>
            </span>
            <b>{l.host_name}</b>
            <small>{short(l.viewer_count)} watching</small>
          </Link>
        ))}
      </div>
    </section>
  );
}

