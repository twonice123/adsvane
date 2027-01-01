"use client";
import { FxI } from "./LiveEffects";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Coin from "./Coin";
import GiftIcon from "./GiftIcon";
import GiftFx from "./GiftFx";
import { coinText } from "@/lib/gifts";
import { COMMENT_MAX, clock, short, type LiveComment } from "@/lib/live";
import type { Gift } from "@/lib/gifts";

export type SentGift = { key: string; name: string; pic: string | null; gift: Gift; times?: number };

// The screen of a live, for the host and for viewers: the video fills the phone,
// the host's name and a red LIVE tag at the top, comments rising on the left,
// hearts floating up on the right, and the comment box at the bottom.
// It only draws; GoLive (host) and LiveWatch (viewer) do the video and the data.

export function Pic({ src, name, size = 36 }: { src: string | null; name: string; size?: number }) {
  return (
    <span className="lv-pic" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : (name.trim()[0] || "G").toUpperCase()}
    </span>
  );
}

const Eye = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="3" fill="currentColor" /></svg>
);
export const Heart = ({ size = 26 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M12 20.5S3.5 15.3 3.5 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.6c0 6.1-8.5 11.3-8.5 11.3z" fill="currentColor" /></svg>
);
const X = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
);
const ShareI = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M14 5l7 7-7 7v-4c-5 0-8.5 1.6-11 5 1-5 4-10 11-11z" fill="currentColor" /></svg>
);
const More = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2" fill="currentColor" /><circle cx="19" cy="12" r="2" fill="currentColor" /></svg>
);
export const FlipI = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 4v3h3M4 13a8 8 0 0 0 14.5 4.5M20 20v-3h-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const GiftI = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="3.5" y="9" width="17" height="11.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M2.5 9h19M12 9v11.5M12 9c-1.5-3.8-6-4.6-6-2 0 1.6 2.6 2 6 2zm0 0c1.5-3.8 6-4.6 6-2 0 1.6-2.6 2-6 2z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
);
const Bubble = ({ off }: { off?: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />{off && <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg>
);

// Hearts float up from the heart button. `burst` goes up by one for each heart to show.
const COLORS = ["#ff5f9e", "#ff7ab6", "#a78bfa", "#7c5cff", "#ff9a8b", "#f472b6"];
function Hearts({ burst }: { burst: number }) {
  const [list, setList] = useState<{ id: number; x: number; c: string; s: number; d: number }[]>([]);
  const last = useRef(burst);
  useEffect(() => {
    const n = Math.min(burst - last.current, 12);
    last.current = burst;
    if (n <= 0) return;
    const add = Array.from({ length: n }, (_, i) => ({
      id: Date.now() + Math.random() + i,
      x: Math.round(Math.random() * 46 - 23),
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      s: 0.8 + Math.random() * 0.6,
      d: i * 120,
    }));
    setList((l) => [...l.slice(-40), ...add]);
    const t = setTimeout(() => setList((l) => l.filter((h) => !add.includes(h))), 2600 + n * 120);
    return () => clearTimeout(t);
  }, [burst]);
  return (
    <div className="lv-hearts" aria-hidden="true">
      {list.map((h) => (
        <i key={h.id} style={{ color: h.c, ["--x" as string]: `${h.x}px`, ["--s" as string]: h.s, animationDelay: `${h.d}ms` }}>
          <Heart size={30} />
        </i>
      ))}
    </div>
  );
}

export default function LiveStage({
  host,
  video,
  hostName,
  hostPic,
  title,
  viewers,
  secs,
  comments,
  commentsOn,
  burst,
  note,
  onClose,
  onEnd,
  onSend,
  onHeart,
  onShare,
  onReport,
  onFlip,
  onEffects,
  onViewers,
  paused,
  micOff,
  onMic,
  onToggleComments,
  onCommentTap,
  onGift,
  gifts = [],
  sound,
  children,
}: {
  host: boolean;
  video: ReactNode;
  hostName: string;
  hostPic: string | null;
  title: string;
  viewers: number;
  secs?: number;
  comments: LiveComment[];
  commentsOn: boolean;
  burst: number;
  note?: string | null;
  onClose?: () => void;
  onEnd?: () => void;
  onSend?: (text: string) => void;
  onHeart?: () => void;
  onShare?: () => void;
  onReport?: () => void;
  onFlip?: () => void;
  onEffects?: () => void;
  /** Host: tap the viewer count to see who is watching. */
  onViewers?: () => void;
  /** The host left for a moment (a call, another app). */
  paused?: boolean;
  /** Host: the mic is muted; tap the Mic button on the right to switch. */
  micOff?: boolean;
  onMic?: () => void;
  onToggleComments?: () => void;
  onCommentTap?: (c: LiveComment) => void;
  onGift?: () => void;
  gifts?: SentGift[];
  sound?: boolean;
  children?: ReactNode;
}) {
  const [text, setText] = useState("");
  // While typing, the box gets the whole row (the buttons step aside), like Instagram.
  const [typing, setTyping] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // Android and iPhone keyboards cover the bottom of the screen without moving it. Lift the
  // comment box and the comments above the keyboard, like Instagram does.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.current?.style.setProperty("--kb", `${kb > 80 ? kb : 0}px`);
      const el = list.current;
      if (el) el.scrollTop = el.scrollHeight;
    };
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    fit();
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [comments.length]);

  function send() {
    const t = text.trim();
    if (!t || !onSend) return;
    onSend(t.slice(0, COMMENT_MAX));
    setText("");
  }

  // Faces of the latest people commenting, for the stack next to the viewer count.
  const faces = [...new Map(comments.filter((c) => c.pic).map((c) => [c.user_id, c.pic as string])).values()].slice(-3).reverse();

  return (
    <div ref={root} className="lv" role="dialog" aria-modal="true" aria-label={`${hostName} live`}>
      {video}
      {paused && (
        <div className="lv-paused" aria-live="polite">
          <Pic src={hostPic} name={hostName} size={84} />
          <b>{host ? "Your live is paused" : `${hostName} will be right back`}</b>
          <small>{host ? "Viewers see this screen until you come back." : "The live is paused for a moment."}</small>
        </div>
      )}
      {/* Viewers tap anywhere on the video to send hearts. */}
      {!host && onHeart && <button type="button" className="lv-tap" onClick={onHeart} aria-label="Send a heart" />}
      <div className="lv-shade-top" />
      <div className="lv-shade" />

      <div className="lv-top">
        <div className="lv-host">
          <Pic src={hostPic} name={hostName} />
          <div className="lv-who">
            <b>{hostName}</b>
            <small><Heart size={11} /> {short(burst)}</small>
          </div>
        </div>
        <div className="lv-right">
          {faces.length > 0 && (
            <span className="lv-faces" aria-hidden="true">
              {faces.map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f} src={f} alt="" />
              ))}
            </span>
          )}
          {onViewers ? (
            <button type="button" className="lv-chip lv-chip-btn" onClick={onViewers} aria-label={`${viewers} watching. See who`}><Eye />{short(viewers)}</button>
          ) : (
            <span className="lv-chip" aria-label={`${viewers} watching`}><Eye />{short(viewers)}</span>
          )}
          <button type="button" className="lv-x" onClick={host ? onEnd : onClose} aria-label={host ? "End live" : "Close"}><X /></button>
        </div>
      </div>
      <div className="lv-sub">
        <span className="lv-tag">LIVE{host && secs !== undefined ? <em>{clock(secs)}</em> : null}</span>
      </div>

      {host && onMic && (
        <div className="lv-rail lv-live-rail">
          <button type="button" onClick={onMic} aria-pressed={!!micOff} aria-label={micOff ? "Unmute mic" : "Mute mic"} className={micOff ? "off" : ""}>
            <MicI off={!!micOff} />
            {micOff ? "Muted" : "Mic"}
          </button>
        </div>
      )}
      {micOff && host && <div className="lv-muted-tag">Your mic is off</div>}
      {note && <div className="lv-note">{note}</div>}

      {gifts.slice(-1).map((g) =>
        g.gift.fx ? (
          <GiftFx key={"fx" + g.key} gift={g.gift} sound={sound} />
        ) : g.gift.motion ? (
          <div key={"m" + g.key} className={"lv-motion lv-" + g.gift.motion} aria-hidden="true">
            <GiftIcon gift={g.gift} />
          </div>
        ) : null,
      )}

      <div className="lv-gifts" aria-live="polite">
        {gifts.slice(-2).map((g) => (
          <div key={g.key} className="lv-gift">
            <Pic src={g.pic} name={g.name} size={34} />
            <span>
              <b>{g.name}</b>
              <span className="lv-gift-c">
                sent {g.gift.name} · <Coin size={12} /> {coinText(g.gift.coins)}
              </span>
            </span>
            <GiftIcon gift={g.gift} />
            {g.times && g.times > 1 ? <em>x{g.times}</em> : null}
          </div>
        ))}
      </div>

      <div className="lv-low">
      {title && <div className="lv-title-low">{title}</div>}
      <div className="lv-feed" ref={list} aria-live="polite">
        <p className="lv-welcome">Welcome to the live! Be kind and follow the Community Guidelines.</p>
        {comments.map((c) => (
          <button type="button" key={c.id} className="lv-c" onClick={onCommentTap ? () => onCommentTap(c) : undefined} disabled={!onCommentTap}>
            <Pic src={c.pic} name={c.name} size={30} />
            <span>
              <b>{c.name}</b>
              {c.body}
            </span>
          </button>
        ))}
        {!commentsOn && <p className="lv-off">Comments are turned off</p>}
      </div>
      </div>

      <Hearts burst={burst} />

      <div className="lv-bottom">
        <div className={`lv-say${typing ? " typing" : ""}`}>
          <form
            className="lv-box"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={commentsOn ? "Add comment…" : "Comments are off"}
              disabled={!commentsOn || !onSend}
              maxLength={COMMENT_MAX}
              enterKeyHint="send"
              autoComplete="off"
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              aria-label="Add comment"
            />
            {text.trim() && (
              // Keeps the keyboard open after sending, so the next comment is one tap away.
              <button type="submit" className="lv-send" onMouseDown={(e) => e.preventDefault()} onTouchStart={(e) => e.preventDefault()} onTouchEnd={(e) => { e.preventDefault(); send(); }}>
                Send
              </button>
            )}
          </form>
          {host ? (
            <>
              <button type="button" className="lv-ib" onClick={onFlip} aria-label="Flip camera"><FlipI /></button>
              {onEffects && <button type="button" className="lv-ib" onClick={onEffects} aria-label="Effects"><FxI /></button>}
              <button type="button" className="lv-ib" onClick={onToggleComments} aria-label={commentsOn ? "Turn comments off" : "Turn comments on"} aria-pressed={!commentsOn}><Bubble off={!commentsOn} /></button>
              <button type="button" className="lv-ib" onClick={onShare} aria-label="Share"><ShareI /></button>
            </>
          ) : (
            <>
              <button type="button" className="lv-ib lv-gift-btn" onClick={onGift} aria-label="Send a gift"><GiftI /></button>
              <button type="button" className="lv-ib" onClick={onShare} aria-label="Share"><ShareI /></button>
              <button type="button" className="lv-ib" onClick={onReport} aria-label="More"><More /></button>
            </>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

// A small sheet that slides up from the bottom (End live?, comment options, report).
export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="lv-sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lv-sheet" role="dialog" aria-modal="true">
        <div className="lv-grab" />
        {children}
      </div>
    </div>
  );
}

export const MicI = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
    <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    {off && <path d="M4 4l16 16" stroke="#ff4d6d" strokeWidth="2.6" strokeLinecap="round" />}
  </svg>
);
