"use client";
import { useEffect, useRef, useState } from "react";
import { dataSaverOn } from "@/lib/prefs";

// A posted video, Instagram style: no player bar. Tap to pause or play, small button for sound.
// Sound stays on or off for the next video too.
let soundOn = true;

export function TapHearts({ hearts }: { hearts: { id: number; x: number; y: number; r: number }[] }) {
  return (
    <>
      {hearts.map((h) => (
        <span key={h.id} className="tap-heart" style={{ left: h.x, top: h.y, ["--r" as string]: `${h.r}deg` }} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="96" height="96"><path d="M12 21s-7.5-4.6-10-9.3C.3 8.4 2.2 4.5 6 4.5c2.3 0 3.7 1.3 6 3.8 2.3-2.5 3.7-3.8 6-3.8 3.8 0 5.7 3.9 4 7.2C19.5 16.4 12 21 12 21z" fill="currentColor" /></svg>
        </span>
      ))}
    </>
  );
}

// Two quick taps: a heart pops up where the finger was, and the post is liked.
export function useDoubleTap(onDouble?: () => boolean | void) {
  const last = useRef(0);
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number; r: number; of?: string }[]>([]);
  function tap(e: React.MouseEvent, of?: string, then?: () => boolean | void) {
    const now = Date.now();
    if (now - last.current > 320) {
      last.current = now;
      return false;
    }
    last.current = now;
    // The heart pops only when the tap adds a like (a second double tap takes it away).
    if ((then || onDouble)?.() === false) return true;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const h = { id: now, x: e.clientX - box.left, y: e.clientY - box.top, r: Math.round(Math.random() * 30 - 15), of };
    setHearts((a) => [...a, h]);
    setTimeout(() => setHearts((a) => a.filter((x) => x.id !== h.id)), 900);
    return true;
  }
  return { tap, hearts };
}

export default function PostVideo({ src, poster, label, active = true, onTap, onDoubleTap }: { src: string; poster?: string; label: string; active?: boolean; onTap?: () => void; onDoubleTap?: () => boolean | void }) {
  const dbl = useDoubleTap(onDoubleTap);
  const v = useRef<HTMLVideoElement>(null);
  const tap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [muted, setMuted] = useState(!soundOn);
  const [paused, setPaused] = useState(false);
  const [hint, setHint] = useState<"" | "play" | "pause">("");
  // Data saver: videos off screen load nothing, the one on screen loads as it plays.
  const [ds, setDs] = useState(false);
  useEffect(() => setDs(dataSaverOn()), []);

  useEffect(() => {
    const el = v.current;
    if (!el) return;
    // Only the video on screen plays; the others wait.
    if (!active) {
      el.pause();
      return;
    }
    el.muted = !soundOn;
    setMuted(!soundOn);
    setPaused(false);
    el.play().catch(() => {
      // Phones may block sound until a tap; play silently instead.
      el.muted = true;
      setMuted(true);
      el.play().catch(() => setPaused(true));
    });
    return () => {
      if (tap.current) clearTimeout(tap.current);
    };
  }, [src, active]);

  function toggle() {
    const el = v.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPaused(false);
      setHint("play");
    } else {
      el.pause();
      setPaused(true);
      setHint("pause");
    }
    setTimeout(() => setHint(""), 700);
  }

  return (
    <div className="pvid">
      <video
        ref={v}
        src={src}
        poster={poster}
        loop
        playsInline
        preload={active ? (ds ? "metadata" : "auto") : ds ? "none" : "metadata"}
        muted={muted}
        aria-label={label}
        onClick={(e) => {
          // Wait a moment so a double tap (like) doesn't also pause.
          if (dbl.tap(e)) {
            if (tap.current) clearTimeout(tap.current);
            tap.current = null;
            return;
          }
          if (tap.current) return;
          tap.current = setTimeout(() => {
            tap.current = null;
            if (onTap) onTap();
            else toggle();
          }, 260);
        }}
      />
      <TapHearts hearts={dbl.hearts} />
      {active && (paused || hint) && (
        <span className={`pvid-big${paused ? " stay" : ""}`} aria-hidden="true">
          {paused || hint === "pause" ? (
            <svg viewBox="0 0 24 24" width="30" height="30"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="30" height="30"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
          )}
        </span>
      )}
      <button
        type="button"
        className="pvid-snd"
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
        onClick={(e) => {
          e.stopPropagation();
          const el = v.current;
          const m = !muted;
          soundOn = !m;
          setMuted(m);
          if (el) {
            el.muted = m;
            if (el.paused) {
              el.play().catch(() => {});
              setPaused(false);
            }
          }
        }}
      >
        {muted ? (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 9.2v5.6c0 .4.3.7.7.7h3l4.4 3.7c.4.3 1 0 1-.5V5.3c0-.5-.6-.8-1-.5L7.2 8.5h-3c-.4 0-.7.3-.7.7z" fill="currentColor" stroke="none" />
            <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 9.2v5.6c0 .4.3.7.7.7h3l4.4 3.7c.4.3 1 0 1-.5V5.3c0-.5-.6-.8-1-.5L7.2 8.5h-3c-.4 0-.7.3-.7.7z" fill="currentColor" stroke="none" />
            <path d="M15.6 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18.4 6.4a8 8 0 0 1 0 11.2" />
          </svg>
        )}
      </button>
    </div>
  );
}
