"use client";

import { useEffect, useRef } from "react";

// A small moving bar so the host can see that the microphone hears them.
export default function MicLevel({ stream }: { stream: MediaStream | null }) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!stream || !track) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    ctx.createMediaStreamSource(new MediaStream([track])).connect(an);
    const buf = new Uint8Array(an.fftSize);
    let raf = 0;
    const wake = () => ctx.state === "suspended" && ctx.resume().catch(() => {});
    wake();
    document.addEventListener("pointerdown", wake);
    const tick = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      const level = Math.min(1, Math.sqrt(sum / buf.length) * 4);
      if (bar.current) bar.current.style.transform = `scaleY(${0.08 + level * 0.92})`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", wake);
      ctx.close().catch(() => {});
    };
  }, [stream]);

  if (!stream?.getAudioTracks().length) return null;
  return (
    <span className="lv-mic" aria-label="Microphone level">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
        <path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <i><b ref={bar} /></i>
      Mic
    </span>
  );
}
