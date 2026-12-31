"use client";
import { useEffect } from "react";
import type { Gift } from "@/lib/gifts";
import GiftIcon from "./GiftIcon";

// Our own little sound effects, made in the browser (no sound files, nothing licensed).
let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = ctx ?? new AC();
  return ctx;
}
function tone(a: AudioContext, type: OscillatorType, from: number, to: number, start: number, len: number, vol = 0.15) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, a.currentTime + start);
  o.frequency.exponentialRampToValueAtTime(to, a.currentTime + start + len);
  g.gain.setValueAtTime(0.0001, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, a.currentTime + start + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + len);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + len + 0.05);
}
export function giftSound(gift: Gift) {
  const a = audio();
  if (!a) return;
  if (gift.fx === "drive") {
    // engine rev up and away
    tone(a, "sawtooth", 55, 190, 0.2, 0.9, 0.12);
    tone(a, "sawtooth", 190, 70, 1.1, 1.0, 0.1);
    tone(a, "square", 40, 90, 0.2, 1.6, 0.04);
  } else if (gift.fx === "spray") {
    for (let i = 0; i < 10; i++) tone(a, "triangle", 2400, 900, 0.3 + i * 0.13, 0.08, 0.06);
    tone(a, "sine", 1320, 1320, 1.8, 0.25, 0.1);
    tone(a, "sine", 1760, 1760, 1.95, 0.4, 0.1);
  } else {
    // a bright chime
    [523, 659, 784, 1047].forEach((f, i) => tone(a, "sine", f, f, 0.2 + i * 0.12, 0.6, 0.1));
  }
}

// Where each thrown rose lands (x, y from the middle) and how much it spins.
const ROSES = [
  ["-38vw", "-20vh", "-260deg"], ["36vw", "-24vh", "300deg"], ["-30vw", "6vh", "-200deg"], ["32vw", "4vh", "220deg"],
  ["-12vw", "-30vh", "-320deg"], ["14vw", "-32vh", "280deg"], ["-40vw", "-4vh", "-180deg"], ["40vw", "-10vh", "240deg"],
  ["-20vw", "14vh", "-300deg"], ["22vw", "16vh", "260deg"], ["0vw", "-36vh", "360deg"], ["-6vw", "10vh", "-220deg"],
];
const BILLS = Array.from({ length: 26 }, (_, i) => i);

// The big effect for a sent gift. Plays once; the parent removes it after `fxLength`.
export default function GiftFx({ gift, sound }: { gift: Gift; sound?: boolean }) {
  useEffect(() => {
    if (sound && gift.fx) giftSound(gift);
  }, [gift, sound]);

  if (gift.fx === "drive")
    return (
      <div className="fx fx-drive" aria-hidden="true">
        <div className="fx-road" />
        <div className={"fx-car" + (gift.img ? "" : " flip")}>
          <span className="fx-lines" />
          <GiftIcon gift={gift} />
          <span className="fx-dust" />
        </div>
      </div>
    );

  if (gift.fx === "spray")
    return (
      <div className="fx fx-spray" aria-hidden="true">
        <div className="fx-hand">
          <GiftIcon gift={gift} />
        </div>
        {BILLS.map((i) => (
          <img
            key={i}
            src="/gifts/bill.svg"
            alt=""
            className="fx-bill"
            style={
              {
                "--x": `${((i * 37) % 100) - 50}vw`,
                "--y": `${-30 - ((i * 53) % 45)}vh`,
                "--r": `${((i * 71) % 720) - 360}deg`,
                animationDelay: `${0.3 + (i % 13) * 0.11}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    );

  if (gift.fx === "mansion")
    return (
      <div className="fx fx-mansion" aria-hidden="true">
        <div className="fx-house">
          <GiftIcon gift={gift} />
        </div>
        <div className="fx-room">
          <img src="/gifts/mansion-inside.svg" alt="" />
          <span className="fx-shine" />
          <span className="fx-door l" />
          <span className="fx-door r" />
          <b className="fx-wow">Welcome home</b>
        </div>
      </div>
    );

  if (gift.fx === "bouquet")
    return (
      <div className="fx fx-bouquet" aria-hidden="true">
        <div className="fx-flowers">
          <GiftIcon gift={gift} />
        </div>
        <div className="fx-bigheart">
          <svg viewBox="0 0 24 24">
            <defs>
              <linearGradient id="fxh" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ff6b8b" />
                <stop offset="1" stopColor="#e0162f" />
              </linearGradient>
            </defs>
            <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.6 1.2 5.3 3.2 1.7-2 3.1-3.2 5.3-3.2 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" fill="url(#fxh)" />
          </svg>
        </div>
        {ROSES.map((r, i) => (
          <img
            key={i}
            src="/gifts/rose.svg"
            alt=""
            className="fx-rose"
            style={{ "--x": r[0], "--y": r[1], "--r": r[2], animationDelay: `${1.3 + i * 0.09}s` } as React.CSSProperties}
          />
        ))}
      </div>
    );

  return null;
}

// How long each effect stays on screen, in ms.
export const fxLength = (g: Gift) => (g.fx === "mansion" ? 7000 : g.fx ? 4200 : 3400);
