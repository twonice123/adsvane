"use client";
import Link from "next/link";
import { shareWithPic, prefetchPic } from "@/lib/sharePic";
import { SHARE } from "@/app/dashboard/[id]/photos/NewPost";
import { VIEWS_OWNER, VIEWS_PUBLIC } from "@/lib/flags";
import { useRouter } from "next/navigation";
import { ago } from "@/lib/time";
import { useCallback, useEffect, useRef, useState } from "react";
import { isVideo } from "@/lib/posts";
import { useBackClose } from "@/lib/useBackClose";
import PostVideo, { TapHearts, useDoubleTap } from "./PostVideo";
import { soundLabel, pickSound } from "@/lib/useSound";
import SoundDisc from "./SoundDisc";
import CoverEdit from "./CoverEdit";
import { noteClick } from "@/app/explore/actions";
import { addComment, addPostToQuick, deletePhoto, setCover, editPhoto, loadComments, loadViewers, noteShare, removeComment, toggle, type Comment, type Viewer } from "@/app/post-actions";

export type Post = {
  id: string;
  url: string;
  /** every photo in the post; people swipe through them */
  pics: string[];
  /** still picture for each video in pics (null for photos) */
  posters?: (string | null)[];
  views: number;
  text: string | null;
  hidden?: boolean;
  title?: string | null;
  /** where it was posted from, shown under the name */
  place?: string | null;
  /** a website the post links to */
  link?: string | null;
  /** the song a video was made with (none: its own sound) */
  sound?: { id: string | null; title: string | null; pic?: string | null } | null;
  /** posted as "Only me": only the business can see it */
  onlyMe?: boolean;
  canComment?: boolean;
  canRepost?: boolean;
  likes: number;
  reposts: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  reposted: boolean;
  /** where the picture sits in its grid tile, in percent (Edit cover) */
  cover?: { x: number; y: number };
  /** false for the cover photo, which can't be liked or saved */
  social: boolean;
  biz: { name: string; slug: string; logo_url: string | null };
};

// "https://www.shop.com/book" → "shop.com"
function linkHost(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}

const Icon = {
  heart: (on: boolean) => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill={on ? "#e0245e" : "none"} stroke={on ? "#e0245e" : "currentColor"} strokeWidth="2" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4c3.5 0 5.8 3.6 4.6 7.1-1.7 4.8-9.2 9.4-9.2 9.4z" /></svg>
  ),
  repost: (on: boolean) => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke={on ? "#1f8a4c" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11V9a3 3 0 0 1 3-3h12" /><path d="m16 3 3 3-3 3" /><path d="M20 13v2a3 3 0 0 1-3 3H5" /><path d="m8 21-3-3 3-3" /></svg>
  ),
  share: () => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12" /><path d="m7 8 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
  ),
  save: (on: boolean) => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
  ),
  comment: () => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" /></svg>
  ),
  eye: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
  ),
  stack: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 3h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M4 7v12a2 2 0 0 0 2 2h12" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
  ),
  video: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M3 8.5h18M9 3l3 5.5M15 3l3 5.5" /><path d="M10 12v5l4.5-2.5z" fill="currentColor" /></svg>
  ),
  play: () => (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>
  ),
  dots: () => (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
  ),
};

function Avatar({ name, url }: { name: string; url: string | null }) {
  return url ? <img className="pv-av" src={url} alt="" /> : <span className="pv-av">{name.slice(0, 1).toUpperCase()}</span>;
}

// Where the picture sits in its grid tile (Edit cover).
const spot = (p: Post) => (p.cover && (p.cover.x !== 50 || p.cover.y !== 50) ? { objectPosition: `${p.cover.x}% ${p.cover.y}%` } : undefined);

// A grid of photos. Tap one to open it as a post: like, repost, share, save,
// and (for the owner) a ⋯ menu to edit the caption, hide it or delete it.
export default function Gallery({
  photos,
  owner = false,
  loginNext,
  initial = 60,
  empty,
  explore = false,
}: {
  /** Explore page: tapping a post's picture or video opens that business's page */
  explore?: boolean;
  photos: Post[];
  owner?: boolean;
  loginNext: string;
  initial?: number;
  empty?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const [mine, setMine] = useState<Record<string, Partial<Post>>>({});
  const [menu, setMenu] = useState<"" | "menu" | "edit" | "delete" | "login" | "views" | "cover" | "share">("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const touch = useRef<number | null>(null);
  const [talk, setTalk] = useState<Comment[] | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const replyBox = useRef<HTMLTextAreaElement>(null);
  // The comment box shows only after tapping the comment button, like Instagram.
  const [say, setSay] = useState(false);
  // Which picture each post shows (posts with several pictures).
  const [slides, setSlides] = useState<Record<string, number>>({});
  const feedRef = useRef<HTMLDivElement>(null);
  const jumpTo = useRef<number | null>(null);
  const openAt = (i: number) => {
    if (explore && photos[i]) noteClick(photos[i].biz.slug).catch(() => {});
    jumpTo.current = i;
    setOpen(i);
  };
  const [flash, setFlash] = useState("");
  const hold = useRef<{ t: ReturnType<typeof setTimeout> | null; fired: boolean }>({ t: null, fired: false });
  const ownerMenu = (i: number) => {
    openAt(i);
    setMenu("menu");
  };
  const [viewers, setViewers] = useState<Viewer[] | null>(null);
  const photoTap = useDoubleTap();
  const list = photos.map((p) => ({ ...p, ...mine[p.id] }));
  const n = list.length;
  const shown = all ? list : list.slice(0, initial);
  const cur = open !== null ? list[open] : null;
  // Ready the business picture so a tap on Share can attach it right away.
  useEffect(() => {
    if (cur?.biz.logo_url) prefetchPic(cur.biz.logo_url, cur.biz.name);
  }, [cur?.biz.logo_url, cur?.biz.name]);

  // Explore: load the pages of the post on screen and the next ones ahead of time,
  // so tapping a post opens the business page straight away.
  useEffect(() => {
    if (!explore || open === null) return;
    const seen = new Set<string>();
    for (const p of photos.slice(open, open + 3)) {
      if (seen.has(p.biz.slug)) continue;
      seen.add(p.biz.slug);
      router.prefetch(`/b/${p.biz.slug}`, { kind: "full" as never });
    }
  }, [explore, open, photos, router]);

  // Arrow keys move to the next or previous post on the page.
  const go = useCallback((d: number) => {
    const box = feedRef.current;
    if (!box || open === null) return;
    box.querySelector<HTMLElement>(`[data-i="${open + d}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);
  const close = useCallback(() => {
    setOpen(null);
    setMenu("");
    setNote("");
  }, []);
  // Phone Back closes the photo instead of leaving the page.
  const leaving = useBackClose(open !== null, close);

  // Opening a post shows every post on one page, starting at the one tapped.
  useEffect(() => {
    const i = jumpTo.current;
    if (i === null || open === null) return;
    jumpTo.current = null;
    const box = feedRef.current;
    if (!box) return;
    const place = () => {
      const el = box.querySelector<HTMLElement>(`[data-i="${i}"]`);
      const bar = box.querySelector<HTMLElement>(".pf-bar");
      if (el) box.scrollTop = el.offsetTop - (bar?.offsetHeight || 0);
    };
    place();
    // Posts take their height from their photo or video, which loads a moment later. Until the
    // member touches the screen, keep the tapped post in place as the ones above it grow, so the
    // feed doesn't slide to another post (Dec 29).
    pinned.current = true;
    const ro = new ResizeObserver(() => pinned.current && place());
    box.querySelectorAll("article[data-i]").forEach((a) => ro.observe(a));
    const release = () => {
      pinned.current = false;
      ro.disconnect();
    };
    const t = setTimeout(release, 4000);
    box.addEventListener("pointerdown", release, { once: true });
    box.addEventListener("wheel", release, { once: true, passive: true });
    box.addEventListener("touchstart", release, { once: true, passive: true });
    window.addEventListener("keydown", release, { once: true });
    return () => {
      clearTimeout(t);
      release();
      box.removeEventListener("pointerdown", release);
      box.removeEventListener("wheel", release);
      box.removeEventListener("touchstart", release);
      window.removeEventListener("keydown", release);
    };
  }, [open]);
  const pinned = useRef(false);
  // The post nearest the middle of the screen is the one that plays and counts a view.
  const ticking = useRef(false);
  function onFeedScroll() {
    if (ticking.current || pinned.current) return;
    ticking.current = true;
    requestAnimationFrame(() => {
      ticking.current = false;
      const box = feedRef.current;
      if (!box) return;
      const mid = box.getBoundingClientRect().top + box.clientHeight / 2;
      let best = -1, dist = Infinity;
      box.querySelectorAll<HTMLElement>("article[data-i]").forEach((a) => {
        const r = a.getBoundingClientRect();
        const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (d < dist) {
          dist = d;
          best = Number(a.dataset.i);
        }
      });
      if (best >= 0) setOpen((o) => (o === best ? o : best));
    });
  }

  // Open a shared photo link (?photo=id) straight away.
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("photo");
    if (!id) return;
    const i = photos.findIndex((p) => p.id === id);
    if (i >= 0) openAt(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the comments for the photo that's open.
  const curId = cur?.id;
  const curSocial = cur?.social;
  useEffect(() => {
    setSay(false);
    if (!curId || !curSocial) return;
    // Count this view (once per person or browser).
    let key = "";
    try {
      key = localStorage.getItem("av_vk") || "";
      if (!key) localStorage.setItem("av_vk", (key = crypto.randomUUID()));
    } catch {}
    fetch("/api/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: curId, key }) })
      .then((r) => r.json())
      .then((x) => typeof x.views === "number" && setMine((m) => ({ ...m, [curId]: { ...m[curId], views: x.views } })))
      .catch(() => {});
  }, [curId, curSocial]);

  useEffect(() => {
    setTalk(null);
    setReply("");
    if (!curId || !curSocial) return;
    let live = true;
    loadComments(curId).then((c) => live && setTalk(c));
    return () => {
      live = false;
    };
  }, [curId, curSocial]);

  async function sendComment(e: React.FormEvent) {
    e.preventDefault();
    if (!cur || !reply.trim() || sending) return;
    setSending(true);
    const r = await addComment(cur.id, reply);
    setSending(false);
    if (r.login) return setMenu("login");
    if (r.error) return setNote(r.error);
    setReply("");
    setTalk(r.comments || []);
    setMine((m) => ({ ...m, [cur.id]: { ...m[cur.id], comments: (r.comments || []).length } }));
  }

  async function dropComment(id: string) {
    if (!cur) return;
    const r = await removeComment(id, cur.id);
    if (r.error) return setNote(r.error);
    setTalk(r.comments || []);
    setMine((m) => ({ ...m, [cur.id]: { ...m[cur.id], comments: (r.comments || []).length } }));
  }

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (menu) return e.key === "Escape" && setMenu("");
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA" && e.key !== "Escape") return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, go, close, menu]);

  // Likes the post that was tapped (by default the one on screen).
  async function flip(kind: "like" | "save" | "repost", post: Post | null = cur) {
    const cur = post;
    if (!cur) return;
    const key = kind === "like" ? "liked" : kind === "save" ? "saved" : "reposted";
    const on = !cur[key];
    const count = kind === "like" ? { likes: cur.likes + (on ? 1 : -1) } : kind === "repost" ? { reposts: cur.reposts + (on ? 1 : -1) } : {};
    const before = mine[cur.id] || {};
    setMine((m) => ({ ...m, [cur.id]: { ...before, [key]: on, ...count } }));
    const r = await toggle(kind, cur.id, on);
    if (r.login || r.error) setMine((m) => ({ ...m, [cur.id]: before }));
    if (r.login) setMenu("login");
    else if (r.error) setNote(r.error);
    else if (kind === "repost") setNote(on ? "Reposted to your page." : "Removed from your page.");
    else if (kind === "save") setNote(on ? "Saved. Find it on your page under Saved." : "Removed from Saved.");
  }

  async function share() {
    if (!cur) return;
    const url = `${location.origin}/b/${cur.biz.slug}?photo=${cur.id}`;
    const told = () => cur.social && noteShare(cur.id).catch(() => {});
    try {
      if (await shareWithPic({ title: cur.biz.name, text: cur.text || `See this from ${cur.biz.name} on Goozio`, url, pic: cur.biz.logo_url })) {
        told();
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      told();
      setNote("Link copied. Paste it anywhere to share.");
    } catch {
      setNote(url);
    }
  }

  // A tap on an app in the Share sheet opens that app with the post's link.
  async function shareTo(to: string) {
    if (!cur) return;
    const url = `${location.origin}/b/${cur.biz.slug}?photo=${cur.id}`;
    const text = cur.text || `See this from ${cur.biz.name} on Goozio`;
    const enc = encodeURIComponent;
    setMenu("");
    if (cur.social) noteShare(cur.id).catch(() => {});
    if (to === "whatsapp") window.open(`https://wa.me/?text=${enc(`${text} ${url}`)}`, "_blank", "noopener");
    else if (to === "facebook") window.open(`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, "_blank", "noopener");
    else if (to === "messages") location.href = `sms:?&body=${enc(`${text} ${url}`)}`;
    else {
      try {
        await navigator.clipboard.writeText(url);
        setNote("Link copied. Paste it anywhere to share.");
      } catch {
        setNote(url);
      }
    }
  }

  // Add Quick: put the picture or video on screen in your Quick, then open your Quick.
  async function toQuick() {
    if (!cur) return;
    setBusy(true);
    const r = await addPostToQuick(cur.id, cur.pics?.[slides[cur.id] || 0] || cur.url);
    setBusy(false);
    if (r.error || !r.businessId) return setNote(r.error || "Couldn't add it to your Quick.");
    setMenu("");
    setOpen(null);
    router.push(`/dashboard/${r.businessId}?quick=1`);
    router.refresh();
  }

  async function ownerDo(fn: () => Promise<{ error?: string }>, after: () => void) {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.error) return setNote(r.error);
    after();
    router.refresh();
  }

  return (
    <>
      {flash && <p className="okline" role="status">{flash}</p>}
      {n === 0 ? (
        empty
      ) : (
        <div className="gal">
          {shown.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`galitem${p.hidden ? " is-hidden" : ""}${owner ? " ownr" : ""}`}
              onClick={() => {
                if (hold.current.fired) return void (hold.current.fired = false);
                openAt(i);
              }}
              onContextMenu={(e) => {
                if (!owner || !p.social) return;
                e.preventDefault();
                ownerMenu(i);
              }}
              onPointerDown={() => {
                if (!owner || !p.social) return;
                hold.current.fired = false;
                hold.current.t = setTimeout(() => {
                  hold.current.fired = true;
                  ownerMenu(i);
                }, 550);
              }}
              onPointerUp={() => hold.current.t && clearTimeout(hold.current.t)}
              onPointerLeave={() => hold.current.t && clearTimeout(hold.current.t)}
              onPointerCancel={() => hold.current.t && clearTimeout(hold.current.t)} aria-label={`Open post ${i + 1} of ${n}`}>
              {isVideo(p.url) ? (
                p.posters?.[0] ? (
                  <img src={p.posters[0]} alt={p.text || `${p.biz.name} video ${i + 1}`} loading="lazy" draggable={false} style={spot(p)} />
                ) : (
                  <video src={`${p.url}#t=0.1`} muted playsInline preload="metadata" aria-label={p.text || `${p.biz.name} video ${i + 1}`} style={spot(p)} />
                )
              ) : (
                <img src={p.url} alt={p.text || `${p.biz.name} photo ${i + 1}`} loading="lazy" draggable={false} style={spot(p)} />
              )}
              {p.hidden && <span className="galtag">Archived</span>}
              {isVideo(p.url) ? (
                <span className="galmulti" aria-label="Video">{Icon.video()}</span>
              ) : (
                p.pics.length > 1 && <span className="galmulti" aria-label={`${p.pics.length} photos`}>{Icon.stack()}</span>
              )}
              {p.social && ((owner && VIEWS_OWNER) || VIEWS_PUBLIC) && (
                <span className="galstats" aria-label={`${p.views} views`}>
                  <span className="galeye">{isVideo(p.url) ? Icon.play() : Icon.eye()} {p.views >= 1000 ? `${(p.views / 1000).toFixed(p.views >= 10000 ? 0 : 1)}K` : p.views}</span>
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      {n > initial && !all && (
        <p style={{ margin: "14px 0 0" }}>
          <button type="button" className="b ghost" onClick={() => setAll(true)}>See all {n} posts</button>
        </p>
      )}

      {cur && open !== null && (
        <div className="pv-back pf" ref={feedRef} role="dialog" aria-modal="true" aria-label="Posts" onScroll={onFeedScroll} onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="pf-bar">
            <button type="button" className="pv-ic" onClick={close} aria-label="Close" autoFocus>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <b>Posts</b>
          </div>
          {list.map((p, i) => {
            const sl = Math.min(slides[p.id] || 0, Math.max(0, p.pics.length - 1));
            const src = p.pics[sl] || p.url;
            const here = i === open;
            const setSl = (k: number) => setSlides((x) => ({ ...x, [p.id]: k }));
            return (
              <article key={p.id} className="pv" data-i={i} onPointerDownCapture={() => i !== open && setOpen(i)} onFocusCapture={() => i !== open && setOpen(i)}>
                <header className="pv-top">
                  <Link href={`/b/${p.biz.slug}`} className="pv-who" onClick={(e) => { e.preventDefault(); if (explore) noteClick(p.biz.slug).catch(() => {}); leaving(`/b/${p.biz.slug}`); close(); }}>
                    <Avatar name={p.biz.name} url={p.biz.logo_url} />
                    <span className="pv-whot">
                      <b>{p.biz.name}</b>
                      {p.place && <small className="pv-place">{p.place}</small>}
                    </span>
                  </Link>
                  {owner && p.social && (
                    <button type="button" className="pv-ic" onClick={() => setMenu("menu")} aria-label="More options">{Icon.dots()}</button>
                  )}
                </header>
                <div
                  className="pv-img"
                  onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
                  onTouchEnd={(e) => {
                    if (touch.current === null) return;
                    const dx = e.changedTouches[0].clientX - touch.current;
                    touch.current = null;
                    if (Math.abs(dx) < 40) return;
                    const k = sl + (dx < 0 ? 1 : -1);
                    if (k >= 0 && k < p.pics.length) setSl(k);
                  }}
                  onClick={(e) => {
                    if (isVideo(src) || (e.target as Element).closest("button")) return;
                    // A double tap likes the post and the feed stays right where it is. A single tap
                    // does nothing: the business page opens only from the name or picture (Jan 1).
                    photoTap.tap(e, p.id, () => {
                      if (!p.social) return false;
                      flip("like", p);
                      return !p.liked;
                    });
                  }}
                >
                  {isVideo(src) ? (
                    <PostVideo key={src} src={src} poster={p.posters?.[sl] || undefined} label={p.text || `${p.biz.name} video`} active={here} onDoubleTap={() => {
                      if (!p.social) return false;
                      flip("like", p);
                      return !p.liked;
                    }} />
                  ) : (
                    <img key={src} src={src} alt={p.text || `${p.biz.name} photo`} loading={Math.abs(i - open) < 3 ? "eager" : "lazy"} />
                  )}
                  <TapHearts hearts={photoTap.hearts.filter((h) => h.of === p.id)} />
                  {p.pics.length > 1 && (
                    <>
                      <span className="pv-n">{sl + 1}/{p.pics.length}</span>
                      {sl > 0 && <button type="button" className="pv-sl prev" onClick={() => setSl(sl - 1)} aria-label="Previous picture">‹</button>}
                      {sl < p.pics.length - 1 && <button type="button" className="pv-sl next" onClick={() => setSl(sl + 1)} aria-label="Next picture">›</button>}
                    </>
                  )}
                </div>
                {p.pics.length > 1 && (
                  <div className="pv-dots" aria-hidden="true">
                    {p.pics.map((_, k) => <span key={k} className={k === sl ? "on" : ""} />)}
                  </div>
                )}
                {p.link && (
                  <a className="pv-link" href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
                    <span>{linkHost(p.link)}</span>
                    <b>Visit</b>
                  </a>
                )}
                {p.onlyMe && <p className="pv-hidden">Only you can see this post.</p>}
                {p.hidden && <p className="pv-hidden">Archived. Only you can see it. Tap ⋯ to show it on your profile again.</p>}
                <div className="pv-acts">
                  {p.social && (
                    <>
                      <button type="button" className="pv-ic" aria-pressed={p.liked} aria-label={p.liked ? "Unlike" : "Like"} onClick={() => flip("like")}>{Icon.heart(p.liked)}</button>
                      {p.canComment !== false && <button type="button" className="pv-ic" aria-label="Comment" onClick={() => { setSay(true); setTimeout(() => replyBox.current?.focus(), 60); }}>{Icon.comment()}</button>}
                      {(p.canRepost !== false || p.reposted) && <button type="button" className="pv-ic" aria-pressed={p.reposted} aria-label={p.reposted ? "Undo repost" : "Repost to your page"} onClick={() => flip("repost")}>{Icon.repost(p.reposted)}</button>}
                    </>
                  )}
                  <button type="button" className="pv-ic" aria-label="Share" onClick={() => (owner && p.social ? setMenu("share") : share())}>{Icon.share()}</button>
                  {p.social && (
                    <button type="button" className="pv-ic pv-right" aria-pressed={p.saved} aria-label={p.saved ? "Remove from saved" : "Save"} onClick={() => flip("save")}>{Icon.save(p.saved)}</button>
                  )}
                </div>
                {p.social && (p.likes > 0 || p.reposts > 0 || (p.views > 0 && ((owner && VIEWS_OWNER) || VIEWS_PUBLIC))) && (
                  <p className="pv-count">
                    {[
                      p.likes > 0 && <b key="l">{p.likes} like{p.likes === 1 ? "" : "s"}</b>,
                      p.reposts > 0 && <span key="r">{p.reposts} repost{p.reposts === 1 ? "" : "s"}</span>,
                      p.views > 0 &&
                        ((owner && VIEWS_OWNER) || VIEWS_PUBLIC) &&
                        (owner ? (
                          <button
                            key="v"
                            type="button"
                            className="lnk pv-views"
                            onClick={async () => {
                              setViewers(null);
                              setMenu("views");
                              setViewers(await loadViewers(p.id));
                            }}
                          >
                            {p.views} view{p.views === 1 ? "" : "s"}
                          </button>
                        ) : (
                          <span key="v">{p.views} view{p.views === 1 ? "" : "s"}</span>
                        )),
                    ]
                      .filter(Boolean)
                      .flatMap((x, k) => (k ? [" · ", x] : [x]))}
                  </p>
                )}
                {p.title && <p className="pv-title">{p.title}</p>}
                {p.text && (
                  <p className="pv-text">
                    <b>{p.biz.name}</b> {p.text}
                  </p>
                )}
                {isVideo(src) && (
                  <button type="button" className="pv-sound" onClick={() => pickSound({ ...p, url: src }, (h) => location.assign(h))} aria-label={`Use this sound: ${soundLabel(p)}`}>
                    <SoundDisc pic={p.sound?.pic || p.biz.logo_url} name={p.biz.name} spin={here} small />
                    <span className="snd-t">{soundLabel(p)}</span>
                    <b>Use sound</b>
                  </button>
                )}
                {here && note && <p className="pv-note" role="status">{note}</p>}
                {p.social && p.comments > 0 && (
                  <button type="button" className="pv-more" onClick={() => setSay(true)}>
                    {p.comments === 1 ? "View 1 comment" : `View all ${p.comments} comments`}
                  </button>
                )}
              </article>
            );
          })}
          {cur.social && say && (
            <div className="cm-page" role="dialog" aria-modal="true" aria-label="Comments">
              <header className="cm-top">
                <button type="button" className="pv-ic" onClick={() => setSay(false)} aria-label="Back to the post">
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <h2>Comments</h2>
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
                      <span className="pv-cmeta">
                        {ago(c.created_at)}
                        {c.canDelete && (
                          <button type="button" className="lnk" onClick={() => dropComment(c.id)}>Delete</button>
                        )}
                      </span>
                    </div>
                  ))
                )}
              </div>
              {cur.canComment === false ? (
                <p className="muted cm-off">Comments are turned off for this post.</p>
              ) : (
              <form className="cm-say" onSubmit={sendComment}>
                <textarea
                  ref={replyBox}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendComment(e);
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
          )}

          {menu === "cover" && (
            <CoverEdit
              key={cur.id}
              src={cur.url}
              video={isVideo(cur.url)}
              start={cur.cover || { x: 50, y: 50 }}
              onClose={() => setMenu("")}
              onSave={async (fd) => {
                const r = await setCover(cur.id, fd);
                if (r.error) return r.error;
                const x = Number(fd.get("x")), y = Number(fd.get("y"));
                setMine((m) => ({
                  ...m,
                  [cur.id]: { ...m[cur.id], cover: { x, y }, ...(r.poster_url ? { posters: [r.poster_url, ...(cur.posters || []).slice(1)] } : {}) },
                }));
                setMenu("");
                setOpen(null);
                setFlash("Cover saved.");
                router.refresh();
              }}
            />
          )}
          {menu && menu !== "cover" && (
            <div className="pv-sheet-back" onClick={(e) => e.target === e.currentTarget && setMenu("")}>
              <div className="pv-sheet" role="dialog" aria-modal="true">
                {menu === "menu" && (
                  <>
                    <button type="button" disabled={busy} onClick={toQuick}>{busy ? "Adding…" : "Add to Quick"}</button>
                    <button type="button" onClick={() => setMenu("cover")}>Edit cover</button>
                    <button type="button" onClick={() => { setDraft(cur.text || ""); setMenu("edit"); }}>Edit caption</button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => ownerDo(() => editPhoto(cur.id, { hidden: !cur.hidden }), () => {
                        setMine((m) => ({ ...m, [cur.id]: { ...m[cur.id], hidden: !cur.hidden } }));
                        setMenu("");
                        setOpen(null);
                        setFlash(cur.hidden ? "Showing on your profile again." : "Archived. Find it any time in ☰ Menu → Archive.");
                      })}
                    >
                      {cur.hidden ? "Show on profile" : "Archive"}
                    </button>
                    <button type="button" className="bad" onClick={() => setMenu("delete")}>Delete</button>
                    <button type="button" className="muted" onClick={() => setMenu("")}>Cancel</button>
                  </>
                )}
                {menu === "share" && (
                  <>
                    <button type="button" disabled={busy} onClick={toQuick}>{busy ? "Adding…" : "Add to Quick"}</button>
                    <div className="pv-apps">
                      {SHARE.map((x) => (
                        <button key={x.key} type="button" className={`pv-app ${x.key}`} onClick={() => shareTo(x.key)}>
                          <span>{x.icon}</span>
                          {x.label}
                        </button>
                      ))}
                      <button type="button" className="pv-app more" onClick={() => { setMenu(""); share(); }}>
                        <span><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2" fill="currentColor" /><circle cx="19" cy="12" r="2" fill="currentColor" /></svg></span>
                        More
                      </button>
                    </div>
                    <button type="button" className="muted" onClick={() => setMenu("")}>Cancel</button>
                  </>
                )}
                {menu === "edit" && (
                  <form
                    className="pv-edit"
                    onSubmit={(e) => {
                      e.preventDefault();
                      ownerDo(() => editPhoto(cur.id, { text: draft }), () => {
                        setMine((m) => ({ ...m, [cur.id]: { ...m[cur.id], text: draft.trim() || null } }));
                        setNote("Caption saved.");
                        setMenu("");
                      });
                    }}
                  >
                    <h3>Edit caption</h3>
                    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2200} rows={5} placeholder="Write a caption…" autoFocus />
                    <div className="btns">
                      <button type="submit" className="b" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
                      <button type="button" className="b ghost" onClick={() => setMenu("")}>Cancel</button>
                    </div>
                  </form>
                )}
                {menu === "delete" && (
                  <>
                    <h3>Delete this photo?</h3>
                    <p className="sub">This can&apos;t be undone. To keep it but stop showing it, choose Archive instead.</p>
                    <button
                      type="button"
                      className="bad"
                      disabled={busy}
                      onClick={() => ownerDo(() => deletePhoto(cur.id), () => {
                        setMenu("");
                        setOpen(null);
                      })}
                    >
                      {busy ? "Deleting…" : "Delete"}
                    </button>
                    <button type="button" className="muted" onClick={() => setMenu("")}>Cancel</button>
                  </>
                )}
                {menu === "views" && (
                  <>
                    <h3>Viewed by</h3>
                    {viewers === null ? (
                      <p className="sub">Loading…</p>
                    ) : (
                      <>
                        <p className="sub">
                          {cur.views} view{cur.views === 1 ? "" : "s"}
                          {viewers.some((v) => !v.signed_in) && ` · ${viewers.filter((v) => !v.signed_in).length} by visitors who aren't signed in`}
                        </p>
                        <ul className="pv-vl">
                          {viewers.filter((v) => v.signed_in).map((v, i) => (
                            <li key={i}><span className="pv-av">{v.name.slice(0, 1).toUpperCase()}</span><b>{v.name}</b><small>{ago(v.viewed_at)}</small></li>
                          ))}
                        </ul>
                      </>
                    )}
                    <button type="button" className="muted" onClick={() => setMenu("")}>Close</button>
                  </>
                )}
                {menu === "login" && (
                  <>
                    <h3>Sign in to like, save and repost</h3>
                    <p className="sub">It&apos;s free. We email you a sign-in link, no password needed. Your reposts show on your own page.</p>
                    <Link className="b" href={`/login?who=member&next=${encodeURIComponent(loginNext.includes("?") ? loginNext : `${loginNext}?photo=${cur.id}`)}`}>Sign in</Link>
                    <button type="button" className="muted" onClick={() => setMenu("")}>Not now</button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
