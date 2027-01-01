"use client";
import { dataSaverOn } from "@/lib/prefs";
import Link from "next/link";
import { shareWithPic, prefetchPic } from "@/lib/sharePic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Post } from "@/app/components/Gallery";
import PostVideo from "@/app/components/PostVideo";
import { soundLabel, pickSound } from "@/lib/useSound";
import SoundDisc from "@/app/components/SoundDisc";
import { ago } from "@/lib/time";
import { noteClick } from "@/app/explore/actions";
import { addComment, loadComments, noteShare, toggle, type Comment } from "@/app/post-actions";

const Ic = {
  heart: (on: boolean) => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill={on ? "#ff3b6b" : "none"} stroke={on ? "#ff3b6b" : "currentColor"} strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4c3.5 0 5.8 3.6 4.6 7.1-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>
  ),
  comment: () => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" /></svg>
  ),
  share: () => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 3 10 14" /><path d="M21 3 14.5 21l-4.5-7-7-4.5z" /></svg>
  ),
  save: (on: boolean) => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
  ),
};

const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));

// Clips: one video fills the screen, swipe up for the next.
export default function Clips({ videos }: { videos: Post[] }) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [mine, setMine] = useState<Record<string, Partial<Post>>>({});
  const [note, setNote] = useState("");
  const [talk, setTalk] = useState<Comment[] | null>(null);
  const [say, setSay] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [more, setMore] = useState<Record<string, boolean>>({});
  const list = videos.map((p) => ({ ...p, ...mine[p.id] }));
  const cur = list[at];
  // Ready the business picture so a tap on Share can attach it right away.
  useEffect(() => {
    if (cur?.biz.logo_url) prefetchPic(cur.biz.logo_url, cur.biz.name);
  }, [cur?.biz.logo_url, cur?.biz.name]);

  // The video filling the screen is the one that plays.
  function onScroll() {
    const el = box.current;
    if (!el) return;
    const i = Math.round(el.scrollTop / Math.max(1, el.clientHeight));
    if (i !== at && i >= 0 && i < list.length) {
      setAt(i);
      setSay(false);
      setNote("");
    }
  }

  // Count a view and get the next business pages ready.
  const curId = cur?.id;
  useEffect(() => {
    if (!curId) return;
    let key = "";
    try {
      key = localStorage.getItem("av_vk") || "";
      if (!key) localStorage.setItem("av_vk", (key = crypto.randomUUID()));
    } catch {}
    fetch("/api/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: curId, key }) }).catch(() => {});
    if (!dataSaverOn()) for (const p of videos.slice(at, at + 2)) router.prefetch(`/b/${p.biz.slug}`);
  }, [curId, at, videos, router]);

  // Arrow keys on a computer.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      const el = box.current;
      if (!el) return;
      if (e.key === "ArrowDown") el.scrollBy({ top: el.clientHeight, behavior: "smooth" });
      if (e.key === "ArrowUp") el.scrollBy({ top: -el.clientHeight, behavior: "smooth" });
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, []);

  const signIn = () => router.push(`/login?who=member&next=${encodeURIComponent("/clips")}`);

  async function flip(kind: "like" | "save") {
    if (!cur) return;
    const key = kind === "like" ? "liked" : "saved";
    const on = !cur[key];
    const before = mine[cur.id] || {};
    setMine((m) => ({ ...m, [cur.id]: { ...before, [key]: on, ...(kind === "like" ? { likes: cur.likes + (on ? 1 : -1) } : {}) } }));
    const r = await toggle(kind, cur.id, on);
    if (r.login || r.error) setMine((m) => ({ ...m, [cur.id]: before }));
    if (r.login) return signIn();
    if (r.error) setNote(r.error);
    else if (kind === "save") setNote(on ? "Saved. Find it on your page under Saved." : "Removed from Saved.");
  }

  async function share() {
    if (!cur) return;
    const url = `${location.origin}/b/${cur.biz.slug}?photo=${cur.id}`;
    try {
      if (await shareWithPic({ title: cur.biz.name, text: cur.text || `See this from ${cur.biz.name} on Goozio`, url, pic: cur.biz.logo_url })) {
        noteShare(cur.id).catch(() => {});
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      noteShare(cur.id).catch(() => {});
      setNote("Link copied. Paste it anywhere to share.");
    } catch {
      setNote(url);
    }
  }

  async function openComments() {
    if (!cur) return;
    setSay(true);
    setTalk(null);
    setTalk(await loadComments(cur.id));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!cur || !reply.trim() || sending) return;
    setSending(true);
    const r = await addComment(cur.id, reply);
    setSending(false);
    if (r.login) return signIn();
    if (r.error) return setNote(r.error);
    setReply("");
    setTalk(r.comments || []);
    setMine((m) => ({ ...m, [cur.id]: { ...m[cur.id], comments: (r.comments || []).length } }));
  }

  const toBiz = (p: Post) => noteClick(p.biz.slug).catch(() => {});

  return (
    <div className="clips" ref={box} onScroll={onScroll}>
      <div className="clips-top">
        <b>Clips</b>
      </div>
      {list.length === 0 && (
        <div className="clip clip-empty">
          <p>No videos yet.</p>
          <p className="muted">When businesses post videos, they show up here.</p>
          <Link href="/explore" className="b">See all posts</Link>
        </div>
      )}
      {list.map((p, i) => (
        <section key={p.id} className="clip" aria-label={`${p.biz.name} video`}>
          {Math.abs(i - at) <= 2 ? (
            <PostVideo src={p.url} poster={p.posters?.[0] || undefined} label={p.text || `${p.biz.name} video`} active={i === at} onDoubleTap={() => {
                if (!cur) return false;
                const liking = !cur.liked;
                flip("like");
                return liking;
              }} />
          ) : (
            p.posters?.[0] && <img className="clip-poster" src={p.posters[0]} alt="" loading="lazy" />
          )}
          <div className="clip-info">
            <Link href={`/b/${p.biz.slug}`} className="clip-who" onClick={() => toBiz(p)}>
              <span className="clip-av">{p.biz.logo_url ? <img src={p.biz.logo_url} alt="" /> : <span>{p.biz.name.slice(0, 1).toUpperCase()}</span>}</span>
              <span className="clip-nm">
                <b>{p.biz.name}</b>
                {p.place && <small className="clip-place">{p.place}</small>}
              </span>
            </Link>
            {p.title && <b className="clip-title">{p.title}</b>}
            {p.text && (
              <p className={more[p.id] ? "open" : undefined} onClick={() => setMore((m) => ({ ...m, [p.id]: !m[p.id] }))}>{p.text}</p>
            )}
            {p.link && (
              <a className="clip-link" href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc">
                {(() => {
                  try {
                    return new URL(p.link).hostname.replace(/^www\./, "");
                  } catch {
                    return "Open link";
                  }
                })()}
              </a>
            )}
            <div className="clip-sndrow">
            <button type="button" className="clip-sndt" onClick={() => pickSound(p, (h) => router.push(h))} aria-label={`Use this sound: ${soundLabel(p)}`}>
              <span className="clip-note-ic">♫</span>
              <span className="snd-t">{soundLabel(p)}</span>
            </button>
            <button type="button" className="clip-disc" onClick={() => pickSound(p, (h) => router.push(h))} aria-label={`Use this sound: ${soundLabel(p)}`}>
              <SoundDisc pic={p.sound?.pic || p.biz.logo_url} name={p.biz.name} spin={i === at} />
            </button>
            </div>
            {i === at && note && <p className="clip-note" role="status">{note}</p>}
            <div className="clip-acts">
              <button type="button" aria-pressed={p.liked} aria-label={p.liked ? "Unlike" : "Like"} onClick={() => flip("like")}>
                {Ic.heart(p.liked)}
                {p.likes > 0 && <span>{short(p.likes)}</span>}
              </button>
              {(p.canComment !== false || p.comments > 0) && (
                <button type="button" aria-label="Comments" onClick={openComments}>
                  {Ic.comment()}
                  {p.comments > 0 && <span>{short(p.comments)}</span>}
                </button>
              )}
              <button type="button" aria-label="Share" onClick={share}>{Ic.share()}<span>Share</span></button>
              <button type="button" aria-pressed={p.saved} aria-label={p.saved ? "Remove from saved" : "Save"} onClick={() => flip("save")}>{Ic.save(p.saved)}<span>{p.saved ? "Saved" : "Save"}</span></button>
            </div>
          </div>
        </section>
      ))}

      {say && cur && (
        <div className="clip-cm-back" onClick={(e) => e.target === e.currentTarget && setSay(false)}>
          <div className="clip-cm" role="dialog" aria-modal="true" aria-label="Comments">
            <header>
              <b>Comments</b>
              <button type="button" className="sh-x" onClick={() => setSay(false)} aria-label="Close comments">✕</button>
            </header>
            <div className="cm-list">
              {talk === null ? (
                <p className="muted cm-empty">Loading comments…</p>
              ) : talk.length === 0 ? (
                <div className="cm-empty">
                  <b>No comments yet</b>
                  <span className="muted">Ask a question or say something nice.</span>
                </div>
              ) : (
                talk.map((c) => (
                  <div key={c.id} className="pv-c">
                    <p>
                      <b>{c.name}</b> {c.body}
                    </p>
                    <span className="pv-cmeta">{ago(c.created_at)}</span>
                  </div>
                ))
              )}
            </div>
            {cur.canComment === false ? (
              <p className="muted cm-off">Comments are turned off for this post.</p>
            ) : (
            <form className="cm-say" onSubmit={send}>
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(e);
                  }
                }}
                rows={1}
                maxLength={1000}
                placeholder="Add a comment…"
                aria-label="Add a comment"
              />
              <button type="submit" className="cm-send" disabled={!reply.trim() || sending}>{sending ? "Sending…" : "Send"}</button>
            </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
