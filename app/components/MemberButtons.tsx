/* eslint-disable @next/next/no-img-element */
"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { shareWithPic, prefetchPic } from "@/lib/sharePic";
import { keepFields } from "@/lib/keepFields";
import { useBackClose } from "@/lib/useBackClose";
import { saveMemberInfo, type MemberState } from "@/app/me/actions";
import Link from "next/link";
import { focusStyle } from "@/lib/data";
import { Sheet } from "./ProfileButtons";
import ProfilePicEdit from "./ProfilePicEdit";
import { TAB_ICONS, LikeHeart } from "./tabIcons";

export type MemberInfo = { id: string; name: string; bio: string | null; avatar_url: string | null; avatar_focus: string | null };

// Edit profile for a personal account: picture, profile name and bio.
// Address, phone number and the Contact button come with a business account (Settings > Account type).
function EditForm({ m, onDone }: { m: MemberInfo; onDone: () => void }) {
  const [state, action, pending] = useActionState<MemberState, FormData>(saveMemberInfo, {});
  const [bio, setBio] = useState(m.bio || "");
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      router.refresh();
      onDone();
    }
  }, [state.ok, router, onDone]);
  return (
    <form onSubmit={keepFields(action)} className="ef">
      <label className="ff">
        <span>Profile name</span>
        <input name="name" required maxLength={60} defaultValue={m.name} />
      </label>
      <label className="ff">
        <span>Bio <em>{bio.length}/2000</em></span>
        <textarea name="bio" maxLength={2000} rows={4} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell people a little about yourself." />
      </label>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <div className="ef-save">
        <button className="b" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}

export type Stat = { n: number; label: string; href: string };

const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K` : String(n));

// A personal account's profile header: centered picture with a colored ring,
// name, numbers, bio and buttons (for the owner, a profile checklist too).
export default function MemberCard({ m, isOwner, profileUrl, qr, stats, steps, tab }: { m: MemberInfo; isOwner: boolean; profileUrl: string; qr: string; stats: Stat[]; tab?: string; steps?: { done: boolean; label: string; action: "edit" | string }[] }) {
  const [open, setOpen] = useState<"" | "edit" | "share">("");
  const [copied, setCopied] = useState(false);
  const close = () => setOpen("");
  useBackClose(!!open, close);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  const done = steps ? steps.filter((x) => x.done).length : 0;

  return (
    <div className="mp">
      <div className="mp-glow" aria-hidden="true" />
      <div className="mp-pic">
        <span className="mp-ring">
          <span className="mp-av">
            {m.avatar_url ? <img src={m.avatar_url} alt="" style={focusStyle(m.avatar_focus)} /> : m.name.trim().charAt(0).toUpperCase()}
          </span>
        </span>
        {isOwner && (
          <button type="button" className="mp-cam" aria-label={m.avatar_url ? "Change profile picture" : "Add profile picture"} onClick={() => setOpen("edit")}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </button>
        )}
      </div>
      <h1 className="mp-name">{m.name}</h1>
      <p className="mp-tag">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
        Personal account
      </p>
      <ul className="mp-stats">
        {stats.map((x) => (
          <li key={x.label}>
            <a href={x.href}><b>{fmt(x.n)}</b><span>{x.label}</span></a>
          </li>
        ))}
      </ul>
      {m.bio && <p className="mp-bio">{m.bio}</p>}
      {isOwner && tab ? (
        <nav className="mp-row mp-row-icons" aria-label="My page">
          <button type="button" className="mp-pen" aria-label="Edit profile" onClick={() => setOpen("edit")}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg></button>
          <Link href="/me?tab=posts" className={`mp-r${tab === "posts" ? " on" : ""}`} aria-label="Posts" aria-current={tab === "posts" ? "page" : undefined}>{TAB_ICONS.photos}</Link>
          <Link href="/me?tab=likes" className={`mp-r${tab === "likes" ? " on" : ""}`} aria-label="Likes" aria-current={tab === "likes" ? "page" : undefined}><LikeHeart /></Link>
          <Link href="/me?tab=saved" className={`mp-r${tab === "saved" ? " on" : ""}`} aria-label="Saved" aria-current={tab === "saved" ? "page" : undefined}>{TAB_ICONS.saved}</Link>
          <button type="button" className="mp-r" aria-label="Share profile" onClick={() => { prefetchPic(m.avatar_url, m.name); setOpen("share"); }}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12" /><path d="m7 8 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
          </button>
          <Link href="/me?tab=drafts" className={`mp-r${tab === "drafts" ? " on" : ""}`} aria-label="Drafts" aria-current={tab === "drafts" ? "page" : undefined}>{TAB_ICONS.drafts}</Link>
        </nav>
      ) : (
      <div className="mp-btns">
          {isOwner ? (
            <>
              <button type="button" className="mp-b mp-main" onClick={() => setOpen("edit")}>Edit profile</button>
              <button type="button" className="mp-b" onClick={() => { prefetchPic(m.avatar_url, m.name); setOpen("share"); }}>Share profile</button>
              <Link className="mp-b mp-icon" href="/me?tab=saved" aria-label="Saved">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
              </Link>
            </>
          ) : (
            <button type="button" className="mp-b mp-main" onClick={() => { prefetchPic(m.avatar_url, m.name); setOpen("share"); }}>Share profile</button>
          )}
        </div>
      )}

      {isOwner && steps && done < steps.length && (
        <section className="mp-steps" aria-label="Complete your profile">
          <div className="mp-steps-top">
            <b>Complete your profile</b>
            <span>{done} of {steps.length}</span>
          </div>
          <div className="mp-bar"><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
          <div className="mp-cards">
            {steps.map((x) => {
              const inner = (
                <>
                  <span className={x.done ? "mp-ic ok" : "mp-ic"} aria-hidden="true">{x.done ? "✓" : "+"}</span>
                  <span>{x.label}</span>
                </>
              );
              return x.done ? (
                <span key={x.label} className="mp-card done">{inner}</span>
              ) : x.action === "edit" ? (
                <button key={x.label} type="button" className="mp-card" onClick={() => setOpen("edit")}>{inner}</button>
              ) : (
                <Link key={x.label} className="mp-card" href={x.action}>{inner}</Link>
              );
            })}
          </div>
        </section>
      )}

      {open === "edit" && (
        <Sheet title="Edit profile" onClose={close}>
          <div className="ef-pics nocover">
            <ProfilePicEdit member businessId="" name={m.name} url={m.avatar_url} focus={m.avatar_focus} />
          </div>
          <EditForm m={m} onDone={close} />
        </Sheet>
      )}

      {open === "share" && (
        <Sheet title="Share profile" onClose={close}>
          <div className="share">
            <p className="sub">Scan this code with a phone camera to open {m.name}&apos;s page.</p>
            <div className="share-qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label={`QR code for ${m.name}`} />
            <p className="share-name">{m.name}</p>
            <div className="copyrow">
              <input readOnly value={profileUrl} aria-label="Profile link" onFocus={(e) => e.currentTarget.select()} />
              <button
                className="b ghost"
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(profileUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {}
                }}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <div className="btns" style={{ marginTop: 12, justifyContent: "center" }}>
              {canShare && (
                <button type="button" className="b" onClick={() => shareWithPic({ title: m.name, url: profileUrl, pic: m.avatar_url }).catch(() => {})}>
                  Send to someone
                </button>
              )}
              <a className="b ghost" download={`${m.name.replace(/[^\w]+/g, "-")}-qr.svg`} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`}>
                Save QR code
              </a>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}
