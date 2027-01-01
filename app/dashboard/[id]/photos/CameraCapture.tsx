"use client";
import Modes from "@/app/live/Modes";
import { clearSound, pendingSound, type PickedSound } from "@/lib/useSound";
import CamAsk, { useCamAsk } from "@/app/components/CamAsk";
import { useEffect, useRef, useState } from "react";
import { readLastPick } from "@/lib/lastPick";
import { VIDEO_BITRATE, recorderType } from "@/lib/media";
import { FILTERS, GROUPS, FxRenderer, engineReady, fxById, fxPreview, loadEngine, needs, type Fx, type FxGroup } from "@/lib/camfx";

// Full-screen camera in Goozio's own style: named filter cards above a purple-pink shutter,
// group chips (For you, Business, Beauty, Color, Backgrounds) and a rounded tool bar at the
// bottom (Flip, Timer, Drafts). Upload sits left of the shutter; small filter previews sit on
// the same line to its right and swipe sideways, so the face stays clear. Tap the shutter for
// a photo, hold it for a video.
// What you see is drawn on a canvas, so the filter is in the saved photo or video too.
// Filter previews show Goozio's model photo, never the member's own face.
const MAX_SECONDS = 180; // same as the longest post
const mss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export default function CameraCapture({
  onShot,
  onGallery,
  onClose,
  drafts = 0,
  onDrafts,
  onLive,
}: {
  /** Shows a Post | Live switch under the camera (only when live video is on) */
  onLive?: () => void;
  onShot: (f: File) => void;
  onGallery: () => void;
  onClose: () => void;
  drafts?: number;
  onDrafts?: () => void;
}) {
  const view = useRef<HTMLVideoElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const fx = useRef<Fx>(FILTERS[0]);
  const rend = useRef<FxRenderer | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const facingRef = useRef(facing);
  facingRef.current = facing;
  const [held, setHeld] = useState(false);
  const [err, setErr] = useState("");
  const [blocked, setBlocked] = useState(false);
  // The last picture picked from the gallery on this phone, shown in the Upload box.
  const [lastPic, setLastPic] = useState("");
  useEffect(() => setLastPic(readLastPick()), []);
  // "Use this sound": the sound shows at the top and plays while you record.
  const [snd, setSnd] = useState<PickedSound | null>(null);
  const sndEl = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const read = () => setSnd(pendingSound());
    read();
    window.addEventListener("gz:sound", read);
    return () => window.removeEventListener("gz:sound", read);
  }, []);
  const [tries, setTries] = useState(0);
  const [ready, setReady] = useState(false);
  const [secs, setSecs] = useState(-1);
  const [sel, setSel] = useState(0);
  const [label, setLabel] = useState("");
  const [fxState, setFxState] = useState<"" | "loading" | "failed">("");
  const [all, setAll] = useState(false);
  const [timer, setTimer] = useState(false);
  const [count, setCount] = useState(0);
  const [group, setGroup] = useState<FxGroup | "all">("all");
  const shown = FILTERS.map((f, i) => ({ f, i })).filter(({ f }) => group === "all" || f.group === group);

  const [gate, allow] = useCamAsk();

  // Camera stream.
  useEffect(() => {
    if (gate !== "ok") return;
    let stop = false;
    (async () => {
      setReady(false);
      setErr("");
      setBlocked(false);
      stream.current?.getTracks().forEach((t) => t.stop());
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          // Ask for Full HD (the phone gives its best up to that). 720p cropped to a tall
          // picture looked soft, because only a third of it was left after the crop.
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
          audio: true,
        });
        // Keep the picture in focus and well exposed where the phone allows it.
        const vt = s.getVideoTracks()[0];
        const caps = (vt?.getCapabilities?.() || {}) as Record<string, unknown>;
        const want: Record<string, string>[] = [];
        for (const k of ["focusMode", "exposureMode", "whiteBalanceMode"]) {
          if (Array.isArray(caps[k]) && (caps[k] as string[]).includes("continuous")) want.push({ [k]: "continuous" });
        }
        if (want.length) await vt.applyConstraints({ advanced: want as MediaTrackConstraintSet[] }).catch(() => {});
        if (stop) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        const v = view.current;
        if (v) {
          v.srcObject = s;
          await v.play().catch(() => {});
        }
        setReady(true);
      } catch (e) {
        if (stop) return;
        const name = (e as DOMException)?.name;
        if (name === "NotAllowedError" || name === "SecurityError") setBlocked(true);
        else setErr("We can't open your camera on this phone. Pick from your gallery instead.");
      }
    })();
    return () => {
      stop = true;
    };
  }, [facing, tries, gate]);

  // Drawing loop: camera → filter → canvas on screen. Full HD (1080 x 1920) for a sharp
  // picture; a slow phone that can't keep up drops to 720 x 1280 so it stays smooth.
  useEffect(() => {
    const r = new FxRenderer(1080, 1920);
    rend.current = r;
    r.out.className = "cam-canvas";
    holder.current?.appendChild(r.out);
    let raf = 0;
    let slow = 0;
    const loop = (t: number) => {
      const v = view.current;
      if (v && v.readyState >= 2) {
        const t0 = performance.now();
        r.draw(v, fx.current, facingRef.current === "user", t);
        const ms = performance.now() - t0;
        if (r.out.width > 720 && rec.current?.state !== "recording") {
          slow = ms > 34 ? slow + 1 : Math.max(0, slow - 1);
          if (slow > 45) r.resize(720, 1280);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      r.out.remove();
    };
  }, []);

  useEffect(
    () => () => {
      if (rec.current?.state === "recording") rec.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  // Choosing a filter: show its name, and load face/background tracking when needed.
  const changedAt = useRef(0);
  function choose(i: number, scroll = false) {
    const f = FILTERS[i];
    changedAt.current = performance.now();
    setSel(i);
    fx.current = f;
    setLabel(f.name);
    const el = strip.current?.querySelector<HTMLElement>(`[data-fx="${f.id}"]`);
    const first = strip.current?.firstElementChild as HTMLElement | null;
    // Slide the chosen filter to the front of the row, next to the shutter.
    if (scroll && el && first) strip.current?.scrollTo({ left: el.offsetLeft - first.offsetLeft, behavior: "smooth" });
    const n = needs(f);
    if (n.length && !engineReady(f)) {
      setFxState("loading");
      Promise.all(n.map(loadEngine)).then(
        () => fx.current === f && setFxState(""),
        () => fx.current === f && setFxState("failed"),
      );
    } else setFxState("");
  }

  useEffect(() => {
    if (!label) return;
    const id = setTimeout(() => setLabel(""), 1400);
    return () => clearTimeout(id);
  }, [label, sel]);

  // Swiping left or right on the picture moves to the next or previous filter in the row.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0];
    swipe.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchEnd(e: React.TouchEvent) {
    const s0 = swipe.current;
    swipe.current = null;
    const t = e.changedTouches[0];
    if (!s0 || secs >= 0) return;
    const dx = t.clientX - s0.x;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(t.clientY - s0.y) * 1.5) return;
    const at = shown.findIndex((x) => x.i === sel);
    const next = shown[Math.max(0, Math.min(shown.length - 1, at + (dx < 0 ? 1 : -1)))];
    if (next && next.i !== sel) choose(next.i, true);
  }

  function photo() {
    const r = rend.current;
    if (!r) return;
    r.out.toBlob((b) => b && onShot(new File([b], "photo.jpg", { type: "image/jpeg" })), "image/jpeg", 0.95);
  }

  function record() {
    const s = stream.current;
    const r = rend.current;
    if (!s || !r) return;
    if (rec.current?.state === "recording") return rec.current.stop();
    // Record the filtered canvas plus the microphone.
    let out: MediaStream = s;
    if (typeof r.out.captureStream === "function") {
      out = r.out.captureStream(30);
      s.getAudioTracks().forEach((t) => out.addTrack(t));
    }
    const mime = recorderType();
    let mr: MediaRecorder;
    try {
      mr = mime ? new MediaRecorder(out, { mimeType: mime, videoBitsPerSecond: VIDEO_BITRATE }) : new MediaRecorder(out);
    } catch {
      return setErr("This phone can't record here. Record with your camera app, then pick it from your gallery.");
    }
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const t0 = performance.now();
    const tick = setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      setSecs(t);
      if (t >= MAX_SECONDS && mr.state === "recording") mr.stop();
    }, 100);
    mr.onstop = () => {
      clearInterval(tick);
      sndEl.current?.pause();
      setSecs(-1);
      if (out !== s) out.getVideoTracks().forEach((t) => t.stop());
      const type = (mr.mimeType || mime || "video/webm").startsWith("video/mp4") ? "video/mp4" : "video/webm";
      const blob = new Blob(chunks, { type });
      if (blob.size) onShot(new File([blob], type === "video/mp4" ? "video.mp4" : "video.webm", { type }));
    };
    rec.current = mr;
    mr.start(250);
    const a = sndEl.current;
    if (a) {
      a.currentTime = 0;
      a.play().catch(() => {});
    }
    setSecs(0);
  }

  // Shutter: a quick tap takes a photo, pressing and holding records a video until you let go
  // (up to 3 minutes). With the 3-second timer on, a tap counts down and then records
  // hands-free; tap again to stop.
  const press = useRef<{ t: ReturnType<typeof setTimeout>; held: boolean } | null>(null);
  function countdownThenRecord() {
    let n = 3;
    setCount(n);
    const id = setInterval(() => {
      n -= 1;
      setCount(n);
      if (n <= 0) {
        clearInterval(id);
        record();
      }
    }, 1000);
  }
  function onPressStart(e: React.PointerEvent<HTMLButtonElement>) {
    if (!ready || count || press.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (rec.current?.state === "recording") {
      rec.current.stop();
      return;
    }
    const p = {
      held: false,
      t: setTimeout(() => {
        p.held = true;
        setHeld(true);
        record();
      }, 280),
    };
    press.current = p;
  }
  function onPressEnd() {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.t);
    if (p.held) {
      setHeld(false);
      if (rec.current?.state === "recording") rec.current.stop();
    } else if (timer) countdownThenRecord();
    else photo();
  }


  const recording = secs >= 0;
  const ring = recording ? Math.min(1, secs / MAX_SECONDS) : 0;
  const cur = fxById(FILTERS[sel].id);

  const card = (f: Fx, i: number, big = false) => (
    <button
      type="button"
      key={f.id}
      data-fx={big ? undefined : f.id}
      className={`gz-card${i === sel ? " on" : ""}${big ? " big" : ""}`}
      onClick={() => (big ? (choose(i, true), setAll(false)) : choose(i, true))}
      aria-label={f.name}
      aria-pressed={i === sel}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <i><img src={fxPreview(f.id)} alt="" loading="lazy" /></i>
      <b>{f.name}</b>
    </button>
  );

  return (
    <div className="cam gz" role="dialog" aria-modal="true" aria-label="Camera">
      <video ref={view} className="cam-src" playsInline muted autoPlay />
      <div ref={holder} className="cam-view" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} />
      <div className="gz-shade-top" />
      {!all && <div className={`gz-shade${recording ? " rec" : ""}`} />}
      {recording && (
        <div className="gz-prog" aria-hidden="true">
          <i style={{ width: `${ring * 100}%` }} />
        </div>
      )}
      <div className="gz-top">
        {!recording && (
          <button type="button" className="gz-ib" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        )}
        {snd && !recording && (
          <span className="gz-snd">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M9 17.5a2.5 2.5 0 1 1-2.5-2.5c.2 0 .4 0 .5.05V5.5l11-2.5v11.5a2.5 2.5 0 1 1-2.5-2.5c.2 0 .4 0 .5.05V6.9L9 8.6z" /></svg>
            <span>{snd.name}</span>
            <button type="button" onClick={clearSound} aria-label="Remove sound">✕</button>
          </span>
        )}
        {snd && <audio ref={sndEl} src={snd.url} preload="auto" playsInline />}
        {recording && (
          <span className="gz-chip">
            <span className="gz-dot" />{mss(secs)} / {mss(MAX_SECONDS)}
          </span>
        )}
      </div>
      {label && !recording && (
        <div className="gz-name">
          {label}
          <small>{cur.id === "split" ? "Left is before, right is after" : "Swipe to change the look"}</small>
        </div>
      )}
      {fxState === "loading" && <div className="tk-note">Loading {cur.name}…</div>}
      {fxState === "failed" && <div className="tk-note">This filter can't run on this phone. Try another one.</div>}
      {count > 0 && <div className="tk-count">{count}</div>}
      {blocked && <Blocked onRetry={() => setTries((n) => n + 1)} onGallery={onGallery} />}
      {gate === "ask" && <CamAsk onAllow={allow} onClose={onClose} />}
      {err && (
        <div className="cam-err">
          <p>{err}</p>
          <button type="button" className="ed-btn" onClick={onGallery}>Choose from gallery</button>
        </div>
      )}

      <div className={`gz-bottom${recording ? " rec" : ""}${blocked || gate === "ask" ? " blocked" : ""}`}>
        <div className="gz-shoot">
          {!recording ? (
            <button type="button" className="gz-up" onClick={onGallery} aria-label="Upload from gallery">
              {lastPic ? <img className="gz-up-pic" src={lastPic} alt="" /> : <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="9" cy="9" r="2" fill="currentColor" /><path d="m4 18 5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>}
              <small>Upload</small>
            </button>
          ) : (
            <span className="gz-up ghost" />
          )}
          <button
            type="button"
            className={`gz-ring${recording ? " rec" : ""}`}
            onPointerDown={onPressStart}
            onPointerUp={onPressEnd}
            onPointerCancel={onPressEnd}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              if (rec.current?.state === "recording") rec.current.stop();
              else if (ready && !count) photo();
            }}
            disabled={!ready}
            aria-label={recording ? "Stop recording" : "Tap for a photo, press and hold for a video"}
            style={{ ["--p" as string]: ring }}
          >
            <span />
          </button>
          {!recording ? (
            <div ref={strip} className="gz-mini" aria-label="Filters">
              {FILTERS.map((f, i) => (
                <button type="button" key={f.id} data-fx={f.id} className={i === sel ? "on" : ""} onClick={() => choose(i, true)} aria-label={f.name} aria-pressed={i === sel}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fxPreview(f.id)} alt="" loading="lazy" />
                </button>
              ))}
              <button type="button" className="gz-mini-all" onClick={() => setAll(true)} aria-label="All filters">
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" fill="currentColor" /><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor" /></svg>
              </button>
            </div>
          ) : (
            <span className="gz-mini ghost" />
          )}
        </div>
        {!recording && <p className="gz-tip">Tap for photo · Hold for video</p>}
        {recording ? (
          <p className="gz-hint">{held ? "Let go to stop" : `${cur.name} · Tap to stop`}</p>
        ) : (
          <div className="gz-bar">
            <button type="button" onClick={() => setFacing(facing === "user" ? "environment" : "user")}>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 4v3h3M4 13a8 8 0 0 0 14.5 4.5M20 20v-3h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Flip
            </button>
            <button type="button" className={timer ? "on" : ""} onClick={() => setTimer(!timer)} aria-pressed={timer}>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 9v4l2.5 2M9 2h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              {timer ? "3s" : "Timer"}
            </button>
            {onDrafts && (
              <button type="button" onClick={onDrafts}>
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M4 10h16M10 14h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                Drafts{drafts ? ` (${drafts})` : ""}
              </button>
            )}
          </div>
        )}
        {onLive && !recording && <Modes on="camera" onLive={onLive} />}
      </div>

      {all && (
        <div className="gz-sheet-back" onClick={(e) => e.target === e.currentTarget && setAll(false)}>
          <div className="gz-sheet" role="dialog" aria-label="Effects">
            <div className="gz-grab" />
            <div className="gz-sheet-top">
              <b>Effects</b>
              <button type="button" onClick={() => setAll(false)}>Done</button>
            </div>
            <div className="gz-tabs" role="tablist">
              {GROUPS.map((g) => (
                <button type="button" role="tab" key={g.id} aria-selected={group === g.id} className={group === g.id ? "on" : ""} onClick={() => setGroup(g.id)}>
                  {g.name}
                </button>
              ))}
            </div>
            {(group === "all" ? (["beauty", "business", "color", "fun", "bg", "hide"] as const) : [group]).map((g) => (
              <section key={g}>
                <h3>{g === "business" ? "Made for your business" : GROUPS.find((x) => x.id === g)?.name}</h3>
                <div className="gz-grid">{FILTERS.map((f, i) => (f.group === g ? card(f, i, true) : null))}</div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


// Websites can't open the phone's Settings app themselves, so we show the exact taps for this phone.
function Blocked({ onRetry, onGallery }: { onRetry: () => void; onGallery: () => void }) {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== "undefined" && "ontouchend" in document);
  const samsung = /SamsungBrowser/.test(ua);
  const steps = ios
    ? ["Tap aA at the bottom (or top) of Safari", "Tap Website Settings", "Set Camera and Microphone to Allow", "Come back and tap Try again"]
    : samsung
      ? ["Tap the lock next to the web address", "Tap Permissions", "Turn on Camera and Microphone", "Come back and tap Try again"]
      : ["Tap the icon left of goozio.com at the top", "Tap Permissions", "Turn on Camera and Microphone", "Come back and tap Try again"];
  return (
    <div className="cam-err cam-blocked">
      <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      <h2>Allow your camera</h2>
      <p>To record here, Goozio needs your camera and microphone. Turn them on in 4 taps:</p>
      <ol>{steps.map((t) => <li key={t}>{t}</li>)}</ol>
      {!ios && <p className="cam-inapp">No settings icon at the top? Goozio is open inside another app. Tap ⋮ at the top right, then Open in Chrome.</p>}
      <button type="button" className="ed-btn cam-retry" onClick={onRetry}>Try again</button>
      <button type="button" className="cam-link" onClick={onGallery}>Choose from gallery instead</button>
    </div>
  );
}
