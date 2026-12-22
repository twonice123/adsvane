"use client";
import { useEffect, useRef, useState } from "react";
import { recorderType } from "@/lib/media";
import { FILTERS, FxRenderer, applyLook, drawCover, engineReady, fxById, loadEngine, needs, paintBackground, type Fx } from "@/lib/camfx";

// Full-screen camera, TikTok-style: swipe the round filters around the shutter, tap the
// middle circle to take a photo or record (up to 15 seconds). Upload (gallery) sits at the
// bottom left and Drafts at the bottom right. What you see is drawn on a canvas, so the
// filter is in the saved photo or video too.
const MAX_SECONDS = 15;
const ITEM = 64; // filter circle size
const GAP = 16;

export default function CameraCapture({
  onShot,
  onGallery,
  onClose,
  drafts = 0,
  onDrafts,
}: {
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
  const [mode, setMode] = useState<"photo" | "video">("video");
  const [err, setErr] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [tries, setTries] = useState(0);
  const [ready, setReady] = useState(false);
  const [secs, setSecs] = useState(-1);
  const [sel, setSel] = useState(0);
  const [label, setLabel] = useState("");
  const [fxState, setFxState] = useState<"" | "loading" | "failed">("");
  const [all, setAll] = useState(false);
  const [timer, setTimer] = useState(false);
  const [count, setCount] = useState(0);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  // Camera stream.
  useEffect(() => {
    let stop = false;
    (async () => {
      setReady(false);
      setErr("");
      setBlocked(false);
      stream.current?.getTracks().forEach((t) => t.stop());
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });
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
  }, [facing, tries]);

  // Drawing loop: camera → filter → canvas on screen.
  useEffect(() => {
    const r = new FxRenderer(720, 1280);
    rend.current = r;
    r.out.className = "cam-canvas";
    holder.current?.appendChild(r.out);
    let raf = 0;
    const loop = (t: number) => {
      const v = view.current;
      if (v && v.readyState >= 2) r.draw(v, fx.current, facingRef.current === "user", t);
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

  // Little previews for each filter, made from the first camera frame.
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const v = view.current;
      if (!v?.videoWidth) return;
      const out: Record<string, string> = {};
      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 96;
      const ctx = c.getContext("2d")!;
      for (const f of FILTERS) {
        if (f.kind === "face") continue;
        if (f.kind === "look") {
          drawCover(ctx, v, 96, 96, facingRef.current === "user");
          applyLook(ctx, f.id, 96, 96);
        } else if (f.id === "blur") {
          ctx.filter = "blur(4px)";
          drawCover(ctx, v, 96, 96, facingRef.current === "user");
          ctx.filter = "none";
        } else {
          const big = document.createElement("canvas");
          big.width = 180;
          big.height = 320;
          paintBackground(big.getContext("2d")!, f.id, 180, 320);
          ctx.drawImage(big, 0, 112, 180, 180, 0, 0, 96, 96);
        }
        out[f.id] = c.toDataURL("image/jpeg", 0.7);
      }
      setThumbs(out);
    }, 400);
    return () => clearTimeout(id);
  }, [ready, facing]);

  // Choosing a filter: show its name, and load face/background tracking when needed.
  const changedAt = useRef(0);
  function choose(i: number, scroll = false) {
    const f = FILTERS[i];
    changedAt.current = performance.now();
    setSel(i);
    fx.current = f;
    setLabel(f.name);
    if (scroll) strip.current?.scrollTo({ left: i * (ITEM + GAP), behavior: "smooth" });
    const n = needs(f);
    if (n && !engineReady(f)) {
      setFxState("loading");
      loadEngine(n).then(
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

  function onScroll() {
    const s = strip.current;
    if (!s) return;
    const i = Math.max(0, Math.min(FILTERS.length - 1, Math.round(s.scrollLeft / (ITEM + GAP))));
    if (i !== sel) choose(i);
  }

  function photo() {
    const r = rend.current;
    if (!r) return;
    r.out.toBlob((b) => b && onShot(new File([b], "photo.jpg", { type: "image/jpeg" })), "image/jpeg", 0.92);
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
      mr = mime ? new MediaRecorder(out, { mimeType: mime, videoBitsPerSecond: 3_500_000 }) : new MediaRecorder(out);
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
      setSecs(-1);
      if (out !== s) out.getVideoTracks().forEach((t) => t.stop());
      const type = (mr.mimeType || mime || "video/webm").startsWith("video/mp4") ? "video/mp4" : "video/webm";
      const blob = new Blob(chunks, { type });
      if (blob.size) onShot(new File([blob], type === "video/mp4" ? "video.mp4" : "video.webm", { type }));
    };
    rec.current = mr;
    mr.start(250);
    setSecs(0);
  }

  function shoot() {
    if (!ready || count) return;
    const go = () => (mode === "photo" ? photo() : record());
    if (!timer || secs >= 0) return go();
    let n = 3;
    setCount(n);
    const id = setInterval(() => {
      n -= 1;
      setCount(n);
      if (n <= 0) {
        clearInterval(id);
        go();
      }
    }, 1000);
  }

  const recording = secs >= 0;
  const ring = recording ? Math.min(1, secs / MAX_SECONDS) : 0;
  const cur = fxById(FILTERS[sel].id);
  return (
    <div className="cam tk" role="dialog" aria-modal="true" aria-label="Camera">
      <video ref={view} className="cam-src" playsInline muted autoPlay />
      <div ref={holder} className="cam-view" />
      <div className="cam-top">
        <button type="button" className="tk-ic" onClick={onClose} aria-label="Close" disabled={recording}>
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
        {recording && <span className="cam-time">0:{String(Math.floor(secs)).padStart(2, "0")} / 0:15</span>}
      </div>
      {!recording && (
        <div className="tk-side">
          <button type="button" className="tk-ic" onClick={() => setFacing(facing === "user" ? "environment" : "user")} aria-label="Flip camera">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 4v3h3M4 13a8 8 0 0 0 14.5 4.5M20 20v-3h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <small>Flip</small>
          </button>
          <button type="button" className={`tk-ic${timer ? " on" : ""}`} onClick={() => setTimer(!timer)} aria-pressed={timer} aria-label="3 second timer">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 9v4l2.5 2M9 2h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <small>{timer ? "3s" : "Timer"}</small>
          </button>
          <button type="button" className="tk-ic" onClick={() => setAll(true)} aria-label="All filters">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="9" cy="10" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="15" cy="10" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="15" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            <small>Filters</small>
          </button>
        </div>
      )}
      {label && !recording && <div className="tk-name">{label}</div>}
      {fxState === "loading" && <div className="tk-note">Loading {cur.name}…</div>}
      {fxState === "failed" && <div className="tk-note">This filter can't run on this phone. Try another one.</div>}
      {count > 0 && <div className="tk-count">{count}</div>}
      {blocked && <Blocked onRetry={() => setTries((n) => n + 1)} onGallery={onGallery} />}
      {err && (
        <div className="cam-err">
          <p>{err}</p>
          <button type="button" className="ed-btn" onClick={onGallery}>Choose from gallery</button>
        </div>
      )}
      <div className="tk-bottom">
        {!recording && (
          <div className="tk-modes" role="tablist">
            <button type="button" role="tab" aria-selected={mode === "video"} className={mode === "video" ? "on" : ""} onClick={() => setMode("video")}>15s</button>
            <button type="button" role="tab" aria-selected={mode === "photo"} className={mode === "photo" ? "on" : ""} onClick={() => setMode("photo")}>PHOTO</button>
          </div>
        )}
        <div className={`tk-wheel${recording ? " rec" : ""}`}>
          <div ref={strip} className="tk-strip" onScroll={onScroll} style={{ ["--item" as string]: `${ITEM}px`, ["--gap" as string]: `${GAP}px` }}>
            {FILTERS.map((f, i) => (
              <button
                type="button"
                key={f.id}
                className={`tk-fx k-${f.kind}${i === sel ? " on" : ""}`}
                onClick={() => (i !== sel ? choose(i, true) : performance.now() - changedAt.current > 500 && shoot())}
                aria-label={f.name}
              >
                {f.id === "normal" ? (
                  <span className={`tk-plain ${mode}`} />
                ) : f.icon ? (
                  <span className="tk-emo">{f.icon}</span>
                ) : thumbs[f.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumbs[f.id]} alt="" />
                ) : (
                  <span className="tk-ph" />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`tk-ring${recording ? " rec" : ""}`}
            onClick={shoot}
            disabled={!ready}
            aria-label={mode === "photo" ? "Take photo" : recording ? "Stop recording" : "Start recording"}
            style={{ ["--p" as string]: ring }}
          >
            {recording && <span />}
          </button>
        </div>
        <div className="tk-row">
          <button type="button" className="tk-tile" onClick={onGallery} disabled={recording} aria-label="Upload from gallery">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="9" cy="9" r="2" fill="currentColor" /><path d="m4 18 5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
            <small>Upload</small>
          </button>
          <button type="button" className="tk-pill" onClick={() => setAll(true)} disabled={recording}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" fill="currentColor" /><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor" /></svg>
            All filters
          </button>
          {onDrafts ? (
            <button type="button" className="tk-tile" onClick={onDrafts} disabled={recording} aria-label="Drafts">
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M4 10h16M10 14h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              <small>Drafts{drafts ? ` (${drafts})` : ""}</small>
            </button>
          ) : (
            <span className="tk-tile" />
          )}
        </div>
      </div>
      {all && (
        <div className="tk-sheet-back" onClick={(e) => e.target === e.currentTarget && setAll(false)}>
          <div className="tk-sheet" role="dialog" aria-label="All filters">
            <div className="tk-sheet-top">
              <b>Filters</b>
              <button type="button" onClick={() => setAll(false)} aria-label="Close">✕</button>
            </div>
            {(["look", "face", "bg"] as const).map((k) => (
              <section key={k}>
                <h3>{k === "look" ? "Color" : k === "face" ? "Face effects" : "Backgrounds"}</h3>
                <div className="tk-grid">
                  {FILTERS.map((f, i) =>
                    f.kind !== k ? null : (
                      <button type="button" key={f.id} className={i === sel ? "on" : ""} onClick={() => { choose(i, true); setAll(false); }}>
                        <span className={`tk-fx k-${f.kind}`}>
                          {f.id === "normal" ? <span className="tk-plain photo" /> : f.icon ? <span className="tk-emo">{f.icon}</span> : thumbs[f.id] ? <img src={thumbs[f.id]} alt="" /> : <span className="tk-ph" />}
                        </span>
                        <small>{f.name}</small>
                      </button>
                    ),
                  )}
                </div>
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
      : ["Tap the settings icon next to the web address", "Tap Permissions", "Turn on Camera and Microphone", "Come back and tap Try again"];
  return (
    <div className="cam-err cam-blocked">
      <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3 3l18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      <h2>Allow your camera</h2>
      <p>To record here, Goozio needs your camera and microphone. Turn them on in 4 taps:</p>
      <ol>{steps.map((t) => <li key={t}>{t}</li>)}</ol>
      <button type="button" className="ed-btn cam-retry" onClick={onRetry}>Try again</button>
      <button type="button" className="cam-link" onClick={onGallery}>Choose from gallery instead</button>
    </div>
  );
}
