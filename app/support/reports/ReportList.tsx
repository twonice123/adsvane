import Link from "next/link";
import { ago } from "@/lib/time";
import { isVideo } from "@/lib/posts";
import ReportButtons from "./ReportButtons";

export type R = {
  id: string; ref?: number; created_at: string; status: "open" | "removed" | "kept"; reason: string; relation: string | null;
  original: string | null; original_link: string | null; details: string | null; full_name: string | null;
  contact_email: string | null; label: string | null; reporter_email: string | null;
  photo_id: string | null; sound_id: string | null; media_url: string | null; poster_url: string | null; post_text: string | null;
  biz_name: string | null; biz_slug: string | null; sound_title: string | null; owner_strikes: number;
};

const REASON: Record<string, string> = { copyright: "Copyright", trademark: "Trademark", other: "Other" };
const STATUS: Record<string, string> = { open: "Needs review", removed: "Removed", kept: "Kept up" };

export default function ReportList({ list }: { list: R[] }) {
  return (
    <>
        {list.length === 0 ? (
          <p className="muted">No reports yet. When someone reports a post, video or sound, it shows up here.</p>
        ) : (
          <ul className="rp-q">
            {list.map((r) => {
              const gone = !r.media_url;
              return (
                <li key={r.id}>
                  <div className="rp-top">
                    {r.sound_id ? (
                      <span className="rp-snd" aria-hidden="true">♫</span>
                    ) : r.media_url ? (
                      isVideo(r.media_url) ? (
                        r.poster_url ? <img className="rp-media" src={r.poster_url} alt="" /> : <video className="rp-media" src={r.media_url} muted playsInline preload="metadata" />
                      ) : (
                        <img className="rp-media" src={r.media_url} alt="" />
                      )
                    ) : (
                      <span className="rp-snd" aria-hidden="true">–</span>
                    )}
                    <div className="rp-meta">
                      <span><span className={`rp-st ${r.status}`}>{STATUS[r.status]}</span> <b>{REASON[r.reason]}</b>{r.ref ? <> · <span style={{ whiteSpace: "nowrap" }}>GZ-{String(r.ref).padStart(6, "0")}</span></> : ""} · {ago(r.created_at)}</span>
                      <b>{r.sound_id ? `Sound: ${r.sound_title || r.label || "deleted"}` : r.biz_name ? r.biz_name : r.label || "Post"}</b>
                      {r.post_text && <small>{r.post_text.slice(0, 140)}</small>}
                      {gone && <small>The content was deleted by its owner.</small>}
                      {r.owner_strikes > 0 && <small className="rp-strike">{r.owner_strikes >= 3 ? "3 of 3 strikes: page turned off" : `${r.owner_strikes} of 3 copyright strikes (last 90 days)`}</small>}
                      {r.media_url && <a href={r.media_url} target="_blank" rel="noopener noreferrer">Open the reported file</a>}
                      {r.biz_slug && <Link href={`/b/${r.biz_slug}`}>Open the profile</Link>}
                    </div>
                  </div>
                  <dl>
                    <dt>Reported by</dt><dd>{r.full_name ? `${r.full_name}, ` : ""}{r.contact_email || r.reporter_email || "Member"}</dd>
                    {r.relation && <><dt>Role</dt><dd>{r.relation === "owner" ? "Rights owner" : "Authorized agent"}</dd></>}
                    {r.original && <><dt>Original</dt><dd>{r.original}</dd></>}
                    {r.original_link && <><dt>Link</dt><dd><a href={r.original_link} target="_blank" rel="noopener noreferrer nofollow">{r.original_link}</a></dd></>}
                    {r.details && <><dt>Details</dt><dd>{r.details}</dd></>}
                  </dl>
                  <ReportButtons id={r.id} status={r.status} gone={gone} />
                </li>
              );
            })}
          </ul>
        )}
    </>
  );
}
