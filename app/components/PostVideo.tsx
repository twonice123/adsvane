"use client";
import { useEffect, useRef, useState } from "react";
import { dataSaverOn } from "@/lib/prefs";

// A posted video, Instagram style: no player bar. Tap to pause or play, small button for sound.
// Sound stays on or off for the next video too.
let soundOn = true;

export default function PostVideo({ src, poster, label, active = true, onTap }: { src: string; poster?: string; label: string; active?: boolean; onTap?: () => void }) {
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
        onClick={() => {
          // Wait a moment so a double tap (like) doesn't also pause.
          if (tap.current) return;
          tap.current = setTimeout(() => {
            tap.current = null;
            if (onTap) onTap();
            else toggle();
          }, 260);
        }}
        onDoubleClick={() => {
          if (tap.current) clearTimeout(tap.current);
          tap.current = null;
        }}
      />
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
