"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/lib/data";
import { compressVideo, shrinkPhoto } from "@/lib/media";
import { ago } from "@/lib/time";
import { useBackClose } from "@/lib/useBackClose";
import type { Story } from "@/lib/stories";
import { addStory, deleteStory } from "@/app/dashboard/story-actions";

const PHOTO_MS = 5000;
const MAX_SECONDS = 30;
const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

// How long a video is, and a still picture from its first moment.
function inspect(file: File): Promise<{ seconds: number; poster: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    let seconds = NaN;
    let finished = false;
    const done = (poster: Blob | null) => {
      if (finished) return;
      finished = true;
      URL.revokeObjectURL(url);
      resolve({ seconds, poster });
    };
    v.onloadedmetadata = () => {
      seconds = v.duration;
      v.currentTime = Math.min(0.1, (v.duration || 1) / 2);
    };
    v.onseeked = () => {
      try {
        const s = Math.min(1, 1080 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * s);
        c.height = Math.round(v.videoHeight * s);
        c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        c.toBlob((b) => done(b), "image/jpeg", 0.82);
      } catch {
        done(null);
      }
    };
    v.onerror = () => done(null);
    setTimeout(() => done(null), 15000);
    v.src = url;
  });
}

const seenKey = (id: string) => `av_story_${id}`;

// A profile picture with stories, like Instagram: a ring when there's a story,
// tap to watch, and (for the owner) a small + at the corner to add one.
export default function StoryPic({
  businessId,
  name,
  logo,
  isOwner,
  stories,
  children,
}: {
  businessId: string;
  name: string;
  logo: string | null;
  isOwner: boolean;
  stories: Story[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState(true);
  const last = stories[stories.length - 1]?.created_at || "";

  useEffect(() => {
    try {
      setSeen(!last || (localStorage.getItem(seenKey(businessId)) || "") >= last);
    } catch {
      setSeen(false);
    }
  }, [businessId, last]);

  function watch() {
    if (!stories.length) return;
    // Start at the first one not seen yet.
    let from = 0;
    try {
      const s = localStorage.getItem(seenKey(businessId)) || "";
      const k = stories.findIndex((x) => x.created_at > s);
      from = k < 0 ? 0 : k;
      localStorage.setItem(seenKey(businessId), last);
    } catch {}
    setSeen(true);
    setOpen(from);
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    const isVideo = f.type.startsWith("video/");
    if (isVideo && !VIDEO_EXT[f.type]) return setErr("Please use an MP4 or MOV video.");
    setBusy("Adding your story…");
    try {
      const sb = browserClient();
      const id = crypto.randomUUID();
      let path = "";
      let poster = "";
      if (isVideo) {
        const i = await inspect(f);
        if (!(i.seconds <= MAX_SECONDS + 0.5)) {
          setBusy("");
          return setErr(Number.isFinite(i.seconds) ? `Stories can be up to ${MAX_SECONDS} seconds. That video is ${Math.round(i.seconds)} seconds.` : "We couldn't read that video. Please try an MP4 or MOV video.");
        }
        let file = f;
        if (f.size > 6 * 1024 * 1024) {
          setBusy("Making the video smaller…");
          file = (await compressVideo(f, undefined, MAX_SECONDS)).file;
          setBusy("Adding your story…");
        }
        path = `${businessId}/story-${id}.${VIDEO_EXT[file.type] || VIDEO_EXT[f.type] || "mp4"}`;
        const up = await sb.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type || f.type, cacheControl: "31536000" });
        if (up.error) throw up.error;
        if (i.poster) {
          poster = `${businessId}/story-${id}.jpg`;
          const pu = await sb.storage.from(PHOTO_BUCKET).upload(poster, i.poster, { contentType: "image/jpeg", cacheControl: "31536000" });
          if (pu.error) poster = "";
        }
      } else {
        const pic = await shrinkPhoto(f, "story");
        if (pic.type !== "image/jpeg") {
          setBusy("");
          return setErr("Please pick a photo (JPG or PNG) or a video.");
        }
        path = `${businessId}/story-${id}.jpg`;
        const up = await sb.storage.from(PHOTO_BUCKET).upload(path, pic, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (up.error) throw up.error;
      }
      const r = await addStory(businessId, path, poster);
      if (r.error) setErr(r.error);
      router.refresh();
    } catch {
      setErr("Couldn't add the story. Please check your connection and try again.");
    }
    setBusy("");
  }

  const ring = stories.length > 0;
  return (
    <div className={`sp${ring ? (seen ? " sp-seen" : " sp-new") : ""}`}>
      <button
        type="button"
        className="sp-pic"
        aria-label={ring ? `See ${name}'s story` : isOwner ? "Add to your story" : name}
        onClick={() => (ring ? watch() : isOwner ? input.current?.click() : undefined)}
        disabled={!ring && !isOwner}
      >
        {children}
      </button>
      {isOwner && (
        <>
          <button type="button" className="sp-add" aria-label="Add to your story" onClick={() => input.current?.click()} disabled={!!busy}>
            {busy ? <span className="spin" aria-hidden="true" /> : (
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 6v12M6 12h12" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
            )}
          </button>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm"
            hidden
            onChange={onPick}
          />
        </>
      )}
      {(busy || err) && <p className={`sp-msg${err ? " err" : ""}`} role="status">{err || busy}</p>}
      {open !== null && (
        <Viewer
          stories={stories}
          start={open}
          name={name}
          logo={logo}
          isOwner={isOwner}
          onClose={() => setOpen(null)}
          onDelete={async (s) => {
            const r = await deleteStory(businessId, s.id);
            if (r.error) setErr(r.error);
            setOpen(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Viewer({
  stories,
  start,
  name,
  logo,
  isOwner,
  onClose,
  onDelete,
}: {
  stories: Story[];
  start: number;
  name: string;
  logo: string | null;
  isOwner: boolean;
  onClose: () => void;
  onDelete: (s: Story) => void;
}) {
  const [i, setI] = useState(start);
  const [pct, setPct] = useState(0);
  const [held, setHeld] = useState(false);
  const [ask, setAsk] = useState(false);
  const vid = useRef<HTMLVideoElement>(null);
  const downAt = useRef(0);
  const s = stories[i];
  useBackClose(true, onClose);

  const next = useCallback(() => {
    setPct(0);
    setI((k) => {
      if (k + 1 >= stories.length) {
        onClose();
        return k;
      }
      return k + 1;
    });
  }, [stories.length, onClose]);
  const prev = () => {
    setPct(0);
    setI((k) => Math.max(0, k - 1));
  };

  // Photos show for 5 seconds; videos for as long as they play.
  const paused = held || ask;
  useEffect(() => {
    if (!s || s.is_video || paused) return;
    const t0 = performance.now() - (pct / 100) * PHOTO_MS;
    let raf = 0;
    const tick = () => {
      const p = Math.min(100, ((performance.now() - t0) / PHOTO_MS) * 100);
      setPct(p);
      if (p >= 100) next();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused]);

  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (paused) v.pause();
    else v.play().catch(() => {
      v.muted = true;
      v.play().catch(() => {});
    });
  }, [paused, i]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    document.addEventListener("keydown", k);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = o;
    };
  }, [next, onClose]);

  if (!s) return null;
  return (
    <div className="sv" role="dialog" aria-modal="true" aria-label={`${name}'s story`}>
      <div className="sv-box">
        <div className="sv-bars" aria-hidden="true">
          {stories.map((x, k) => (
            <span key={x.id}><i style={{ width: `${k < i ? 100 : k === i ? pct : 0}%` }} /></span>
          ))}
        </div>
        <div className="sv-top">
          {logo ? <img className="sv-av" src={logo} alt="" /> : <span className="sv-av">{name.slice(0, 1).toUpperCase()}</span>}
          <b>{name}</b>
          <small>{ago(s.created_at)}</small>
          {isOwner && (
            <button type="button" className="sv-btn" onClick={() => setAsk(true)} aria-label="Delete this story">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          <button type="button" className="sv-btn" onClick={onClose} aria-label="Close story">✕</button>
        </div>
        <div
          className="sv-media"
          onPointerDown={() => {
            downAt.current = Date.now();
            setHeld(true);
          }}
          onPointerUp={(e) => {
            setHeld(false);
            if (Date.now() - downAt.current > 350) return; // holding just pauses
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            if (e.clientX - r.left < r.width / 3) prev();
            else next();
          }}
          onPointerLeave={() => setHeld(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {s.is_video ? (
            <video
              key={s.id}
              ref={vid}
              src={s.url}
              poster={s.poster_url || undefined}
              playsInline
              autoPlay
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration) setPct((v.currentTime / v.duration) * 100);
              }}
              onEnded={next}
            />
          ) : (
            <img key={s.id} src={s.url} alt={`${name} story`} draggable={false} />
          )}
        </div>
        {ask && (
          <div className="pv-sheet-back" onClick={(e) => e.target === e.currentTarget && setAsk(false)}>
            <div className="pv-sheet" role="dialog" aria-modal="true">
              <h3>Delete this story?</h3>
              <button type="button" className="bad" onClick={() => onDelete(s)}>Delete</button>
              <button type="button" className="muted" onClick={() => setAsk(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
