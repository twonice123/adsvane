/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useRef, useState } from "react";
import { focusStyle, focusText, parseFocus, type Focus } from "@/lib/data";
import { saveFocus } from "../photo-actions";
import PhotoUpload from "./photos/PhotoUpload";

// Profile picture or cover photo you set up in place, like Facebook:
// empty, tap "Add" to open the gallery; once added, drag with one finger
// and pinch with two to zoom. It saves by itself.
export default function PicFrame({ businessId, kind, url, focus, name }: { businessId: string; kind: "logo" | "cover"; url: string | null; focus: string | null; name: string }) {
  const [f, setF] = useState<Focus>(parseFocus(focus));
  const [hint, setHint] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ f: Focus; mid: { x: number; y: number }; dist: number } | null>(null);
  const moved = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fRef = useRef(f);
  fRef.current = f;

  useEffect(() => setF(parseFocus(focus)), [focus, url]);
  // Show "pinch and drag" for a moment when a picture is there.
  useEffect(() => {
    if (!url) return;
    setHint(true);
    const t = setTimeout(() => setHint(false), 3500);
    return () => clearTimeout(t);
  }, [url]);

  const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
  function snapshot() {
    const list = [...pts.current.values()];
    const mid = { x: list.reduce((s, p) => s + p.x, 0) / list.length, y: list.reduce((s, p) => s + p.y, 0) / list.length };
    const dist = list.length > 1 ? Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) : 0;
    start.current = { f: fRef.current, mid, dist };
  }
  function down(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button")) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {}
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    snapshot();
    setHint(false);
  }
  function move(e: React.PointerEvent) {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = start.current;
    const r = box.current?.getBoundingClientRect();
    if (!s || !r) return;
    const list = [...pts.current.values()];
    const mid = { x: list.reduce((a, p) => a + p.x, 0) / list.length, y: list.reduce((a, p) => a + p.y, 0) / list.length };
    const z = list.length > 1 && s.dist ? clamp((s.f.z * Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y)) / s.dist, 1, 3) : s.f.z;
    const k = 140 / z;
    setF({ z, x: clamp(s.f.x - ((mid.x - s.mid.x) / r.width) * k, 0, 100), y: clamp(s.f.y - ((mid.y - s.mid.y) / r.height) * k, 0, 100) });
    moved.current = true;
  }
  function up(e: React.PointerEvent) {
    pts.current.delete(e.pointerId);
    if (pts.current.size) return snapshot();
    start.current = null;
    if (!moved.current) return;
    moved.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => saveFocus(businessId, kind, focusText(fRef.current)), 400);
  }
  // Mouse wheel zoom on computers.
  function wheel(e: React.WheelEvent) {
    if (!url) return;
    setF((v) => ({ ...v, z: clamp(v.z - e.deltaY * 0.002, 1, 3) }));
    moved.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { moved.current = false; saveFocus(businessId, kind, focusText(fRef.current)); }, 600);
  }

  const what = kind === "logo" ? "profile picture" : "cover photo";
  return (
    <div
      ref={box}
      className={`pf-frame ${kind === "logo" ? "pf-logo lg xl" : "pf-cover cover big"}`}
      onPointerDown={url ? down : undefined}
      onPointerMove={url ? move : undefined}
      onPointerUp={url ? up : undefined}
      onPointerCancel={url ? up : undefined}
      onWheel={wheel}
      aria-label={url ? `Your ${what}. Drag to move, pinch to zoom.` : undefined}
    >
      {url ? (
        <>
                    {kind === "cover" ? (
            <img className="cover-img" src={url} alt="" draggable={false} style={focusStyle(f)} />
          ) : (
            <span className="pf-clip"><img src={url} alt="" draggable={false} style={focusStyle(f)} /></span>
          )}
          {hint && <span className="pf-hint" aria-hidden="true">Pinch to zoom · drag to move</span>}
          <PhotoUpload businessId={businessId} kind={kind} label="📷" ariaLabel={`Change ${what}`} className="pf-change" wrapClass="pf-change-wrap" />
        </>
      ) : (
        <PhotoUpload businessId={businessId} kind={kind} label={kind === "logo" ? "+ Add profile" : "+ Add cover"} ariaLabel={`Add ${what} for ${name}`} className="pf-add" wrapClass="pf-add-wrap" />
      )}
    </div>
  );
}
