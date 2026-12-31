"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { browserClient } from "@/lib/supabase/client";
import { publish, swapCamera, clock, short, TITLE_MAX, type Link as VideoLink, type LiveComment } from "@/lib/live";
import LiveStage, { FlipI, Heart, Pic, Sheet } from "./LiveStage";

const OK_KEY = "gz_live_ok";

// Before going live: the camera fills the screen, with a title box and the Go Live button.
export function Setup({
  video,
  name,
  pic,
  title,
  setTitle,
  agreed,
  setAgreed,
  askAgree,
  busy,
  err,
  onGo,
  onClose,
  onFlip,
  onPost,
}: {
  video: ReactNode;
  name: string;
  pic: string | null;
  title: string;
  setTitle: (t: string) => void;
  agreed: boolean;
  setAgreed: (b: boolean) => void;
  askAgree: boolean;
  busy: boolean;
  err: string | null;
  onGo: () => void;
  onClose: () => void;
  onFlip: () => void;
  onPost: () => void;
}) {
  return (
    <div className="lv lv-setup" role="dialog" aria-modal="true" aria-label="Go live">
      {video}
      <div className="lv-shade-top" />
      <div className="lv-shade tall" />
      <div className="lv-top">
        <button type="button" className="lv-x" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
        <button type="button" className="lv-x" onClick={onFlip} aria-label="Flip camera"><FlipI /></button>
      </div>

      <div className="lv-setup-card">
        <div className="lv-setup-row">
          <Pic src={pic} name={name} size={52} />
          <label className="lv-title">
            <span>Live title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} placeholder="Add a title so people know what's on" />
          </label>
        </div>
        {askAgree && (
          <label className="lv-agree">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I&apos;m 18 or older and I&apos;ll follow the <Link href="/live-policy" target="_blank">Live Policy</Link>.</span>
          </label>
        )}
        <p className="lv-public">Your live is public. Anyone on Goozio can watch and comment.</p>
        {err && <p className="lv-err">{err}</p>}
        <button type="button" className="lv-go" onClick={onGo} disabled={busy || (askAgree && !agreed)}>
          {busy ? "Starting…" : "Go Live"}
        </button>
      </div>

      <div className="lv-modes" role="tablist" aria-label="Camera mode">
        <button type="button" role="tab" aria-selected={false} onClick={onPost}>Post</button>
        <button type="button" role="tab" aria-selected className="on">Live</button>
      </div>
    </div>
  );
}

// After the live: how it went.
export function Summary({ secs, peak, hearts, comments, onDone }: { secs: number; peak: number; hearts: number; comments: number; onDone: () => void }) {
  return (
    <div className="lv lv-done" role="dialog" aria-modal="true" aria-label="Live ended">
      <div className="lv-done-card">
        <span className="lv-done-badge"><Heart size={30} /></span>
        <h2>Your live has ended</h2>
        <p className="muted">Thanks for going live. Here&apos;s how it went.</p>
        <div className="lv-stats">
          <div><b>{clock(secs)}</b><small>Length</small></div>
          <div><b>{short(peak)}</b><small>Top viewers</small></div>
          <div><b>{short(hearts)}</b><small>Hearts</small></div>
          <div><b>{short(comments)}</b><small>Comments</small></div>
        </div>
        <button type="button" className="lv-go" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

function Countdown({ n }: { n: number }) {
  return <div className="lv-count" aria-live="assertive">{n}</div>;
}

type Phase = "setup" | "count" | "live" | "ended";

export default function GoLive({ name, pic, businessId, back }: { name: string; pic: string | null; businessId: string | null; back: string }) {
  const router = useRouter();
  const view = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const link = useRef<VideoLink | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [phase, setPhase] = useState<Phase>("setup");
  const [title, setTitle] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [askAgree, setAskAgree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [count, setCount] = useState(3);
  const [liveId, setLiveId] = useState<string | null>(null);
  const [startAt, setStartAt] = useState(0);
  const [secs, setSecs] = useState(0);
  const [viewers, setViewers] = useState(0);
  const [peak, setPeak] = useState(0);
  const [hearts, setHearts] = useState(0);
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [total, setTotal] = useState(0);
  const [commentsOn, setCommentsOn] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const [picked, setPicked] = useState<LiveComment | null>(null);

  useEffect(() => {
    setAskAgree(localStorage.getItem(OK_KEY) !== "1");
  }, []);

  // Camera and microphone.
  useEffect(() => {
    let stop = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 }, frameRate: { ideal: 30 } }, audio: { echoCancellation: true, noiseSuppression: true } })
      .then(async (s) => {
        if (stop) return s.getTracks().forEach((t) => t.stop());
        const old = stream.current;
        stream.current = s;
        if (view.current) view.current.srcObject = s;
        if (link.current) await swapCamera(link.current, s).catch(() => {});
        old?.getTracks().forEach((t) => t.stop());
      })
      .catch(() => setErr("Goozio needs your camera and microphone to go live. Allow them for this site, then try again."));
    return () => {
      stop = true;
    };
  }, [facing]);

  useEffect(
    () => () => {
      link.current?.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    []
  );

  async function go() {
    if (!stream.current) return setErr("Your camera isn't ready yet.");
    setBusy(true);
    setErr(null);
    localStorage.setItem(OK_KEY, "1");
    const r = await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, businessId }) })
      .then((x) => x.json())
      .catch(() => ({ error: "No connection. Check your internet and try again." }));
    if (!r?.id) {
      setBusy(false);
      return setErr(r?.error || "We couldn't start your live. Try again.");
    }
    try {
      link.current = await publish(stream.current, r.publish, (s) => {
        if (s === "disconnected" || s === "failed") setNote("Weak connection. Trying to reconnect…");
        if (s === "connected") setNote(null);
      });
    } catch {
      await fetch(`/api/live?id=${r.id}`, { method: "DELETE" }).catch(() => {});
      setBusy(false);
      return setErr("We couldn't send your video. Check your connection and try again.");
    }
    setLiveId(r.id);
    setBusy(false);
    setPhase("count");
    for (let n = 3; n > 0; n--) {
      setCount(n);
      await new Promise((ok) => setTimeout(ok, 900));
    }
    await browserClient().rpc("live_on", { p_live: r.id });
    setStartAt(Date.now());
    setPhase("live");
  }

  // While live: the timer, checking in, and the comments, hearts and viewers as they happen.
  useEffect(() => {
    if (phase !== "live" || !liveId) return;
    const sb = browserClient();
    const tick = setInterval(() => setSecs((Date.now() - startAt) / 1000), 1000);
    const ping = setInterval(() => sb.rpc("live_ping", { p_live: liveId }), 20000);
    const ch = sb
      .channel(`live-host-${liveId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "live_comments", filter: `live_id=eq.${liveId}` }, (p: { new: unknown }) => {
        const c = p.new as LiveComment & { hidden: boolean };
        if (c.hidden) return;
        setComments((l) => [...l.slice(-60), c]);
        setTotal((n) => n + 1);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "live_comments", filter: `live_id=eq.${liveId}` }, (p: { new: unknown }) => {
        const c = p.new as LiveComment & { hidden: boolean };
        if (c.hidden) setComments((l) => l.filter((x) => x.id !== c.id));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "lives", filter: `id=eq.${liveId}` }, (p: { new: unknown }) => {
        const l = p.new as { viewer_count: number; peak_viewers: number; heart_count: number; status: string };
        setViewers(l.viewer_count);
        setPeak((x) => Math.max(x, l.peak_viewers));
        setHearts(l.heart_count);
        if (l.status === "ended") finish(false);
      })
      .subscribe();
    return () => {
      clearInterval(tick);
      clearInterval(ping);
      sb.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, liveId, startAt]);

  // Leaving the page ends the live too.
  useEffect(() => {
    if (!liveId || phase === "ended") return;
    const bye = () => navigator.sendBeacon?.(`/api/live/end?id=${liveId}`);
    window.addEventListener("pagehide", bye);
    return () => window.removeEventListener("pagehide", bye);
  }, [liveId, phase]);

  const finish = useCallback(
    async (tell = true) => {
      setEnding(false);
      link.current?.stop();
      link.current = null;
      stream.current?.getTracks().forEach((t) => t.stop());
      setSecs((Date.now() - startAt) / 1000);
      setPhase("ended");
      if (tell && liveId) await fetch(`/api/live?id=${liveId}`, { method: "DELETE" }).catch(() => {});
    },
    [liveId, startAt]
  );

  async function share() {
    if (!liveId) return;
    const url = `${location.origin}/live/${liveId}`;
    const text = title ? `${name} is live on Goozio: ${title}` : `${name} is live on Goozio`;
    if (navigator.share) await navigator.share({ url, text }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(url).catch(() => {});
      setNote("Link copied");
      setTimeout(() => setNote(null), 2000);
    }
  }

  async function toggleComments() {
    if (!liveId) return;
    const on = !commentsOn;
    setCommentsOn(on);
    await browserClient().rpc("live_comments_set", { p_live: liveId, p_on: on });
  }

  const vid = <video ref={view} className={`lv-video${facing === "user" ? " mirror" : ""}`} playsInline muted autoPlay />;

  if (phase === "ended") return <Summary secs={secs} peak={peak} hearts={hearts} comments={total} onDone={() => router.replace(back)} />;
  if (phase === "setup" || phase === "count")
    return (
      <>
        <Setup
          video={vid}
          name={name}
          pic={pic}
          title={title}
          setTitle={setTitle}
          agreed={agreed}
          setAgreed={setAgreed}
          askAgree={askAgree}
          busy={busy || phase === "count"}
          err={err}
          onGo={go}
          onClose={() => router.replace(back)}
          onFlip={() => setFacing(facing === "user" ? "environment" : "user")}
          onPost={() => (history.length > 1 ? router.back() : router.replace(back))}
        />
        {phase === "count" && <Countdown n={count} />}
      </>
    );

  return (
    <LiveStage
      host
      video={vid}
      hostName={name}
      hostPic={pic}
      title={title}
      viewers={viewers}
      secs={secs}
      comments={comments}
      commentsOn={commentsOn}
      burst={hearts}
      note={note}
      onEnd={() => setEnding(true)}
      onShare={share}
      onFlip={() => setFacing(facing === "user" ? "environment" : "user")}
      onToggleComments={toggleComments}
      onCommentTap={setPicked}
    >
      {ending && (
        <Sheet onClose={() => setEnding(false)}>
          <h3>End your live?</h3>
          <p className="muted">Viewers will see that your live has ended.</p>
          <button type="button" className="lv-sheet-btn bad" onClick={() => finish()}>End live</button>
          <button type="button" className="lv-sheet-btn" onClick={() => setEnding(false)}>Keep going</button>
        </Sheet>
      )}
      {picked && (
        <Sheet onClose={() => setPicked(null)}>
          <h3>{picked.name}</h3>
          <p className="muted lv-quote">&ldquo;{picked.body}&rdquo;</p>
          <button
            type="button"
            className="lv-sheet-btn"
            onClick={async () => {
              setComments((l) => l.filter((x) => x.id !== picked.id));
              setPicked(null);
              await browserClient().rpc("live_hide_comment", { p_comment: picked.id });
            }}
          >
            Hide comment
          </button>
          <button
            type="button"
            className="lv-sheet-btn bad"
            onClick={async () => {
              setComments((l) => l.filter((x) => x.user_id !== picked.user_id));
              setPicked(null);
              await browserClient().rpc("live_remove", { p_live: liveId, p_user: picked.user_id });
            }}
          >
            Remove {picked.name} from this live
          </button>
          <button type="button" className="lv-sheet-btn" onClick={() => setPicked(null)}>Cancel</button>
        </Sheet>
      )}
    </LiveStage>
  );
}
