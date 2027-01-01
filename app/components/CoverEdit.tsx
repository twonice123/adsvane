"use client";
import { useEffect, useRef, useState } from "react";
import { drawFrame, seekTo, toJpeg } from "@/lib/videoFrame";
import { useBackClose } from "@/lib/useBackClose";

const THUMBS = 8;

// Edit cover (owner, from a post's ⋯ menu): slide along a video to pick the moment that
// shows in the grid, and drag the picture to move it inside its tile. Photos: drag only.
export default function CoverEdit({
  src,
  video,
  start,
  onClose,
  onSave,
}: {
  src: string;
  video: boolean;
  start: { x: number; y: number };
  onClose: () => void;
  onSave: (fd: FormData) => Promise<string | undefined>;
}) {
  const [pos, setPos] = useState(start);
  const [at, setAt] = useState(0); // 0..1 along the video
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const tile = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLVideoElement & HTMLImageElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const seeking = useRef<{ busy: boolean; next: number | null }>({ busy: false, next: null });
  useBackClose(true, onClose);

  // Frames along the bottom strip.
  useEffect(() => {
    if (!video) return;
    let stop = false;
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onloadedmetadata = async () => {
      const len = isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
      const out: string[] = [];
      for (let i = 0; i < THUMBS && !stop; i++) {
        await seekTo(v, ((i + 0.5) / THUMBS) * len);
        const c = drawFrame(v, 160);
        try {
          out.push(c ? c.toDataURL("image/jpeg", 0.6) : "");
        } catch {
          out.push("");
        }
        if (!stop) setThumbs([...out]);
      }
      v.removeAttribute("src");
      v.load();
    };
    v.src = src;
    return () => {
      stop = true;
      v.removeAttribute("src");
      v.load();
    };
  }, [src, video]);

  // Show the moment under the box (one seek at a time; the newest spot wins).
  const show = async (f: number) => {
    const v = media.current as HTMLVideoElement | null;
    if (!v || !video) return;
    const s = seeking.current;
    if (s.busy) return void (s.next = f);
    s.busy = true;
    const len = isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
    if (len) await seekTo(v, Math.min(len - 0.05, f * len));
    s.busy = false;
    if (s.next !== null) {
      const n = s.next;
      s.next = null;
      show(n);
    }
  };

  const pickAt = (clientX: number) => {
    const r = strip.current?.getBoundingClientRect();
    if (!r) return;
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    setAt(f);
    setMoved(true);
    show(f);
  };

  // How far the picture reaches past the tile on each side (what can be moved).
  const spare = () => {
    const t = tile.current, m = media.current;
    if (!t || !m) return { w: 0, h: 0 };
    const mw = (m as HTMLVideoElement).videoWidth || (m as HTMLImageElement).naturalWidth;
    const mh = (m as HTMLVideoElement).videoHeight || (m as HTMLImageElement).naturalHeight;
    if (!mw || !mh) return { w: 0, h: 0 };
    const s = Math.max(t.clientWidth / mw, t.clientHeight / mh);
    return { w: mw * s - t.clientWidth, h: mh * s - t.clientHeight };
  };

  async function done() {
    setBusy(true);
    setErr("");
    const fd = new FormData();
    fd.set("x", String(Math.round(pos.x)));
    fd.set("y", String(Math.round(pos.y)));
    if (video && moved && media.current) {
      let c: HTMLCanvasElement | null = null;
      try {
        c = drawFrame(media.current as HTMLVideoElement);
      } catch {
        c = null;
      }
      const blob = c ? await toJpeg(c).catch(() => null) : null;
      if (!blob) {
        setBusy(false);
        return setErr("Couldn't read that moment of the video. Please try another spot.");
      }
      fd.set("still", new File([blob], "cover.jpg", { type: "image/jpeg" }));
    }
    const e = await onSave(fd);
    setBusy(false);
    if (e) setErr(e);
  }

  return (
    <div className="ce" role="dialog" aria-modal="true" aria-label="Edit cover">
      <div className="ce-top">
        <button type="button" className="ce-x" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <b>Edit cover</b>
        <button type="button" className="ce-done" onClick={done} disabled={busy}>{busy ? "Saving…" : "Done"}</button>
      </div>

      <div className="ce-mid">
        <div
          className="ce-tile"
          ref={tile}
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const sp = spare();
            const nx = sp.w > 1 ? d.x - ((e.clientX - d.px) / sp.w) * 100 : 50;
            const ny = sp.h > 1 ? d.y - ((e.clientY - d.py) / sp.h) * 100 : 50;
            setPos({ x: Math.max(0, Math.min(100, nx)), y: Math.max(0, Math.min(100, ny)) });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {video ? (
            <video
              ref={media}
              src={src}
              crossOrigin="anonymous"
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={() => show(0)}
              style={{ objectPosition: `${pos.x}% ${pos.y}%` }}
            />
          ) : (
            <img ref={media} src={src} alt="" draggable={false} style={{ objectPosition: `${pos.x}% ${pos.y}%` }} />
          )}
          <span className="ce-grid" aria-hidden="true" />
        </div>
        <p className="ce-hint">
          {video ? "Slide the box to pick the moment people see in your grid. Drag the picture to move it." : "Drag the picture to choose what shows in your grid."}
        </p>
        {err && <p className="ce-err" role="alert">{err}</p>}
      </div>

      {video && (
        <div className="ce-bottom">
          <div
            className="ce-strip"
            ref={strip}
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              pickAt(e.clientX);
            }}
            onPointerMove={(e) => e.buttons && pickAt(e.clientX)}
          >
            {Array.from({ length: THUMBS }, (_, i) =>
              thumbs[i] ? <img key={i} src={thumbs[i]} alt="" draggable={false} /> : <i key={i} />,
            )}
            <span className="ce-pick" style={{ left: `calc(${at} * (100% - 44px))` }} aria-hidden="true" />
          </div>
          <input
            className="ce-range"
            type="range"
            min={0}
            max={1000}
            value={Math.round(at * 1000)}
            aria-label="Moment of the video used as the cover"
            onChange={(e) => {
              const f = Number(e.target.value) / 1000;
              setAt(f);
              setMoved(true);
              show(f);
            }}
          />
        </div>
      )}
    </div>
  );
}
