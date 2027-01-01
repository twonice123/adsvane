"use client";
import Link from "next/link";
import CamAsk, { useCamAsk } from "@/app/components/CamAsk";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { browserClient } from "@/lib/supabase/client";
import MicLevel from "./MicLevel";
import { coinText, hostEarns, money } from "@/lib/gifts";
import Coin from "./Coin";
import { publish, swapCamera, clock, short, TITLE_MAX, type Link as VideoLink, type LiveComment } from "@/lib/live";
import LiveStage, { FlipI, Heart, Pic, Sheet } from "./LiveStage";
import Modes from "./Modes";
import Viewers from "./Viewers";
import LiveEffects, { FxI } from "./LiveEffects";
import { FxRenderer, engineReady, fxById, loadEngine, needs, type Fx } from "@/lib/camfx";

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
  mic,
  onFx,
  goLabel = "Go LIVE",
  counting = false,
}: {
  counting?: boolean;
  onFx: () => void;
  goLabel?: string;
  video: ReactNode;
  mic: MediaStream | null;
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
  // Once a title is added, the card at the top steps away and the title sits above Go LIVE
  // (tap it to change it).
  const [editing, setEditing] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing) box.current?.focus();
  }, [editing]);
  const showCard = editing || !title.trim();
  return (
    <div className={`lv lv-setup${counting ? " counting" : ""}`} role="dialog" aria-modal="true" aria-label="Go live">
      {video}
      <div className="lv-shade-top" />
      <div className="lv-shade tall" />

      <div className="lv-top">
        <div className="lv-setup-card" hidden={!showCard}>
          <span className="lv-cover">
            <Pic src={pic} name={name} size={64} />
          </span>
          <label className="lv-title">
            <input
              ref={box}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onFocus={() => setEditing(true)}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              enterKeyHint="done"
              maxLength={TITLE_MAX}
              placeholder="Add a title"
              aria-label="Live title"
            />
            <small>{name} · Public</small>
          </label>
        </div>
        <button type="button" className="lv-x" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
      </div>

      <div className="lv-rail">
        <button type="button" onClick={onFlip}><FlipI />Flip</button>
        <button type="button" onClick={onFx}><FxI />Effects</button>
        <MicLevel stream={mic} />
      </div>

      <div className="lv-setup-bottom">
        {!showCard && (
          <button type="button" className="lv-title-pill" onClick={() => setEditing(true)} aria-label="Change title">
            <span>{title}</span>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
          </button>
        )}
        {askAgree && (
          <label className="lv-agree">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I&apos;m 18 or older and I&apos;ll follow the <Link href="/live-policy" target="_blank">Live Policy</Link>.</span>
          </label>
        )}
        {err && <p className="lv-err">{err}</p>}
        <button type="button" className="lv-go" onClick={onGo} disabled={busy || (askAgree && !agreed)}>
          {busy ? "Starting…" : goLabel}
        </button>
        <Modes on="live" onCamera={onPost} />
      </div>
    </div>
  );
}

// After the live: how it went.
export function Summary({ secs, peak, comments, gifts = 0, coins = 0, onDone }: { secs: number; peak: number; comments: number; gifts?: number; coins?: number; onDone: () => void }) {
  const earn = hostEarns(coins);
  return (
    <div className="lv lv-done" role="dialog" aria-modal="true" aria-label="Live ended">
      <div className="lv-done-card">
        <span className="lv-done-badge"><Coin size={34} /></span>
        <h2>LIVE ended</h2>
        <p className="muted">Thanks for going live. Here&apos;s how it went.</p>
        <div className="lv-stats">
          <div><b>{clock(secs)}</b><small>Length</small></div>
          <div><b>{short(peak)}</b><small>Viewers</small></div>
          <div><b>{short(gifts)}</b><small>Gifts</small></div>
          <div><b>{short(comments)}</b><small>Comments</small></div>
        </div>
        <div className="lv-earn">
          <div><small>Coins received</small><b><Coin size={18} /> {coinText(coins)}</b></div>
          <div><small>Your earnings (70%)</small><b>{money(earn)}</b></div>
        </div>
        <button type="button" className="lv-go" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

function Countdown({ n }: { n: number }) {
  return (
    <div className="lv-count" aria-live="assertive">
      {n > 0 ? <b key={n}>{n}</b> : <small>Connecting…</small>}
    </div>
  );
}

type Phase = "setup" | "count" | "live" | "ended";

export default function GoLive({ me, name, pic, businessId, back, resume = null }: { me: string; name: string; pic: string | null; businessId: string | null; back: string; resume?: string | null }) {
  const router = useRouter();
  const stream = useRef<MediaStream | null>(null);
  // The camera plays into a hidden video; each frame is drawn with the chosen effect onto a
  // tall canvas, and that canvas (plus the mic) is what viewers get.
  const cam = useRef<HTMLVideoElement | null>(null);
  const rend = useRef<FxRenderer | null>(null);
  const out = useRef<MediaStreamTrack | null>(null);
  const fx = useRef<Fx>(fxById("normal"));
  const facingRef = useRef<"user" | "environment">("user");
  const [fxId, setFxId] = useState("normal");
  const [fxOpen, setFxOpen] = useState(false);
  const [vwOpen, setVwOpen] = useState(false);
  const [fxState, setFxState] = useState<"" | "loading" | "failed">("");
  const link = useRef<VideoLink | null>(null);
  // Where the video is sent, kept so the phone can send again after a call or another app.
  const pubUrl = useRef<string | null>(null);
  // Coming back to a live that is still on (from the LIVE circle in Explore).
  const [back4, setBack4] = useState<{ startedAt: number } | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  facingRef.current = facing;
  const [phase, setPhase] = useState<Phase>("setup");
  const [title, setTitle] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [askAgree, setAskAgree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [tries, setTries] = useState(0);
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
  const [mic, setMic] = useState<MediaStream | null>(null);
  // Mute: the mic keeps running but sends silence until you tap it again.
  const [micOff, setMicOff] = useState(false);
  const micOffRef = useRef(false);
  micOffRef.current = micOff;

  useEffect(() => {
    setAskAgree(localStorage.getItem(OK_KEY) !== "1");
  }, []);

  const [gate, allow] = useCamAsk();

  // Camera and microphone.
  useEffect(() => {
    if (gate !== "ok") return;
    let stop = false;
    navigator.mediaDevices
      // Take the camera's own full picture (no forced shape). Asking for an exact 720 x 1280
      // made the browser cut a small piece out of the middle, so faces looked huge and soft.
      // The effect canvas then fits it to the tall screen.
      ?.getUserMedia({
        video: { facingMode: facing, resizeMode: "none", width: { ideal: 1280 }, frameRate: { ideal: 30 } } as MediaTrackConstraints,
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      .then(async (s) => {
        if (stop) return s.getTracks().forEach((t) => t.stop());
        // No zoom, steady focus and light, where the phone allows it.
        const vt = s.getVideoTracks()[0];
        const caps = (vt?.getCapabilities?.() || {}) as Record<string, unknown>;
        const want: Record<string, unknown>[] = [];
        const z = caps.zoom as { min?: number } | undefined;
        if (z && typeof z.min === "number") want.push({ zoom: z.min });
        for (const k of ["focusMode", "exposureMode", "whiteBalanceMode"]) {
          if (Array.isArray(caps[k]) && (caps[k] as string[]).includes("continuous")) want.push({ [k]: "continuous" });
        }
        if (want.length) await vt.applyConstraints({ advanced: want as MediaTrackConstraintSet[] }).catch(() => {});
        const old = stream.current;
        stream.current = s;
        s.getAudioTracks().forEach((t) => (t.enabled = !micOffRef.current));
        setMic(s);
        const v = cam.current;
        if (v) {
          v.srcObject = s;
          await v.play().catch(() => {});
        }
        const a = s.getAudioTracks()[0];
        if (link.current && out.current) await swapCamera(link.current, new MediaStream(a ? [out.current, a] : [out.current])).catch(() => {});
        old?.getTracks().forEach((t) => t.stop());
        setBlocked(false);
        setErr(null);
      })
      .catch((e: { name?: string }) => {
        if (e?.name === "NotAllowedError" || e?.name === "SecurityError") return setBlocked(true);
        if (e?.name === "NotReadableError") return setErr("Another app is using your camera. Close it, then tap Try again.");
        setErr("We couldn't open your camera. Tap Try again.");
      });
    return () => {
      stop = true;
    };
  }, [facing, tries, gate]);

  // The hidden camera video and the effect canvas, made once.
  function ensure() {
    if (rend.current && cam.current) return rend.current;
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.className = "lv-cam-src";
    cam.current = v;
    const r = new FxRenderer(720, 1280);
    r.fit = true;
    r.out.className = "lv-canvas";
    rend.current = r;
    const cs = (r.out as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream }).captureStream?.(30);
    out.current = cs?.getVideoTracks()[0] || null;
    return r;
  }

  // Drawing loop: camera, then the effect, onto the tall canvas (720 x 1280, or 540 x 960
  // on a slow phone so the live stays smooth).
  useEffect(() => {
    const r = ensure();
    let raf = 0;
    let slow = 0;
    const loop = (t: number) => {
      const v = cam.current;
      if (v && v.readyState >= 2) {
        const t0 = performance.now();
        r.draw(v, fx.current, facingRef.current === "user", t);
        const ms = performance.now() - t0;
        if (r.out.width > 540) {
          slow = ms > 30 ? slow + 1 : Math.max(0, slow - 1);
          if (slow > 45) r.resize(540, 960);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Where the picture shows (the setup screen and the live screen each have one).
  const holder = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const r = ensure();
    el.appendChild(cam.current!);
    el.appendChild(r.out);
    cam.current!.play().catch(() => {});
  }, []);

  function pickFx(id: string) {
    const f = fxById(id);
    fx.current = f;
    setFxId(f.id);
    const n = needs(f);
    if (n.length && !engineReady(f)) {
      setFxState("loading");
      Promise.all(n.map(loadEngine)).then(
        () => fx.current === f && setFxState(""),
        () => fx.current === f && setFxState("failed"),
      );
    } else setFxState("");
  }

  useEffect(
    () => () => {
      link.current?.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      out.current?.stop();
    },
    []
  );

  // What the camera really gives (size, zoom), logged on the server to fix phone problems.
  function camInfo() {
    const st = stream.current?.getVideoTracks()[0]?.getSettings?.() as (MediaTrackSettings & { zoom?: number }) | undefined;
    const r = rend.current?.out;
    return { w: st?.width, h: st?.height, zoom: st?.zoom, out: r ? `${r.width}x${r.height}` : null, screen: `${window.innerWidth}x${window.innerHeight}`, ua: navigator.userAgent.slice(0, 160) };
  }

  useEffect(() => {
    if (!resume) return;
    browserClient()
      .rpc("live_resume", { p_live: resume })
      .then(({ data }: { data: unknown }) => {
        const row = (data as { publish_url: string; title: string; started_at: string; comments_on: boolean; viewer_count: number; peak_viewers: number; heart_count: number }[] | null)?.[0];
        if (!row) return router.replace("/live/go");
        pubUrl.current = row.publish_url;
        setTitle(row.title);
        setCommentsOn(row.comments_on);
        setViewers(row.viewer_count);
        setPeak(row.peak_viewers);
        setHearts(row.heart_count);
        setLiveId(resume);
        setBack4({ startedAt: row.started_at ? new Date(row.started_at).getTime() : Date.now() });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume]);

  // Send the camera (with its effect) and the mic to the video service.
  async function sendVideo(url: string) {
    const s0 = stream.current!;
    const a = s0.getAudioTracks()[0];
    const send = out.current ? new MediaStream(a ? [out.current, a] : [out.current]) : s0;
    link.current = await publish(send, url, (s) => {
      if (s === "disconnected" || s === "failed") setNote("Weak connection. Trying to reconnect…");
      if (s === "connected") setNote(null);
    });
  }

  // Back to a paused live: send video again to the same live, with its comments.
  async function goBack() {
    if (!stream.current) return setErr("Your camera isn't ready yet.");
    if (!liveId || !pubUrl.current || !back4) return;
    setBusy(true);
    setErr(null);
    try {
      await sendVideo(pubUrl.current);
    } catch {
      setBusy(false);
      return setErr("We couldn't send your video. Check your connection and try again.");
    }
    const sb = browserClient();
    await sb.rpc("live_pause", { p_live: liveId, p_on: false });
    const { data } = await sb.from("live_comments").select("id, user_id, name, pic, body, created_at").eq("live_id", liveId).order("id", { ascending: false }).limit(30);
    if (data) setComments((data as LiveComment[]).reverse());
    setBusy(false);
    setStartAt(back4.startedAt);
    setPhase("live");
  }

  // Tap Go LIVE: the 3, 2, 1 starts right away in the middle of the screen while the live is
  // set up at the same time, so there's no waiting on "Starting…".
  async function go() {
    if (!stream.current) return setErr("Your camera isn't ready yet.");
    setErr(null);
    localStorage.setItem(OK_KEY, "1");
    setPhase("count");
    const counting = (async () => {
      for (let n = 3; n > 0; n--) {
        setCount(n);
        await new Promise((ok) => setTimeout(ok, 1000));
      }
      setCount(0);
    })();
    const starting = (async () => {
      const r = await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, businessId, cam: camInfo() }) })
        .then((x) => x.json())
        .catch(() => ({ error: "No connection. Check your internet and try again." }));
      if (!r?.id) throw new Error(r?.error || "We couldn't start your live. Try again.");
      pubUrl.current = r.publish;
      try {
        await sendVideo(r.publish);
      } catch {
        await fetch(`/api/live?id=${r.id}`, { method: "DELETE" }).catch(() => {});
        throw new Error("We couldn't send your video. Check your connection and try again.");
      }
      return r.id as string;
    })();
    let id: string;
    try {
      [, id] = await Promise.all([counting, starting]);
    } catch (e) {
      setPhase("setup");
      return setErr((e as Error).message);
    }
    setLiveId(id);
    await browserClient().rpc("live_on", { p_live: id });
    setStartAt(Date.now());
    setPhase("live");
  }

  // While live: the timer, checking in, and the comments, hearts and viewers as they happen.
  useEffect(() => {
    if (phase !== "live" || !liveId) return;
    const sb = browserClient();
    const tick = setInterval(() => setSecs((Date.now() - startAt) / 1000), 1000);
    // .then() is what actually sends the call.
    const ping = setInterval(() => sb.rpc("live_ping", { p_live: liveId }).then(() => {}), 20000);
    const ch = sb
      .channel(`live-host-${liveId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "live_comments", filter: `live_id=eq.${liveId}` }, (p: { new: unknown }) => {
        const c = p.new as LiveComment & { hidden: boolean };
        if (c.hidden) return;
        setComments((l) => (l.some((x) => x.id === c.id) ? l : [...l.slice(-60), c]));
        if (c.user_id !== me) setTotal((n) => n + 1);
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

  // Leaving for a moment (a call, another app, the screen turns off) pauses the live, and
  // coming back carries on. Viewers see "be right back". After 5 minutes away it ends by itself.
  useEffect(() => {
    if (phase !== "live" || !liveId) return;
    const sb = browserClient();
    const away = () => navigator.sendBeacon?.(`/api/live/pause?id=${liveId}`);
    const onVis = async () => {
      if (document.visibilityState === "hidden") return void sb.rpc("live_pause", { p_live: liveId, p_on: true }).then(() => {});
      sb.rpc("live_pause", { p_live: liveId, p_on: false }).then(() => {});
      // The phone may have turned the camera off or dropped the video link while away.
      const cam0 = stream.current?.getVideoTracks()[0];
      if (!cam0 || cam0.readyState === "ended" || cam0.muted) setTries((n) => n + 1);
      const st = link.current?.pc.connectionState;
      if (pubUrl.current && (!st || st === "failed" || st === "closed" || st === "disconnected")) {
        setNote("Reconnecting…");
        link.current?.stop();
        link.current = null;
        await new Promise((ok) => setTimeout(ok, 800));
        await sendVideo(pubUrl.current).catch(() => setNote("Weak connection. Trying to reconnect…"));
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", away);
    // The phone's Back button asks "End your live?" instead of leaving by accident.
    history.pushState({ live: liveId }, "");
    const onBack = () => {
      history.pushState({ live: liveId }, "");
      setEnding(true);
    };
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", away);
      window.removeEventListener("popstate", onBack);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const vid = <div ref={holder} className="lv-video lv-holder" />;
  const fxSheet = fxOpen && <LiveEffects sel={fxId} state={fxState} onPick={pickFx} onClose={() => setFxOpen(false)} />;

  if (phase === "ended") return <Summary secs={secs} peak={peak} comments={total} onDone={() => router.replace(back)} />;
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
          askAgree={askAgree && !back4}
          busy={busy || phase === "count"}
          counting={phase === "count"}
          err={err}
          onGo={back4 ? goBack : go}
          goLabel={back4 ? "Continue LIVE" : "Go LIVE"}
          mic={mic}
          onFx={() => setFxOpen(true)}
          onClose={() => router.replace(back)}
          onFlip={() => setFacing(facing === "user" ? "environment" : "user")}
          onPost={() => (history.length > 1 ? router.back() : router.replace(back))}
        />
        {fxSheet}
        {phase === "count" && <Countdown n={count} />}
        {gate === "ask" && <CamAsk live onAllow={allow} onClose={() => router.replace(back)} />}
        {blocked && <Blocked onRetry={() => setTries(tries + 1)} onClose={() => router.replace(back)} />}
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
      onSend={async (body) => {
        if (!liveId) return;
        const { data, error } = await browserClient().from("live_comments").insert({ live_id: liveId, user_id: me, body }).select("id, user_id, name, pic, body, created_at").single();
        if (error || !data) {
          setNote("Your comment couldn't be sent. Try again.");
          return void setTimeout(() => setNote(null), 2500);
        }
        const c = data as LiveComment;
        setComments((l) => (l.some((x) => x.id === c.id) ? l : [...l.slice(-60), c]));
      }}
      onShare={share}
      onFlip={() => setFacing(facing === "user" ? "environment" : "user")}
      onToggleComments={toggleComments}
      onCommentTap={setPicked}
      onEffects={() => setFxOpen(true)}
      onViewers={() => setVwOpen(true)}
      micOff={micOff}
      onMic={() => {
        const off = !micOff;
        stream.current?.getAudioTracks().forEach((t) => (t.enabled = !off));
        setMicOff(off);
      }}
    >
      {fxSheet}
      {vwOpen && <Viewers liveId={liveId} count={viewers} onClose={() => setVwOpen(false)} />}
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

// The phone blocked the camera or microphone. A website can't open Settings itself,
// so we show the exact taps for this browser and a Try again button.
function Blocked({ onRetry, onClose }: { onRetry: () => void; onClose: () => void }) {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== "undefined" && "ontouchend" in document);
  const samsung = /SamsungBrowser/.test(ua);
  const steps = ios
    ? ["Tap aA next to the web address", "Tap Website Settings", "Set Camera and Microphone to Allow", "Come back and tap Try again"]
    : samsung
      ? ["Tap the lock next to the web address", "Tap Permissions", "Turn on Camera and Microphone", "Come back and tap Try again"]
      : ["Tap the icon left of goozio.com at the top", "Tap Permissions (or Site settings)", "Set Camera and Microphone to Allow", "Come back and tap Try again"];
  return (
    <div className="lv-blocked" role="dialog" aria-modal="true" aria-label="Allow camera and microphone">
      <div className="lv-blocked-card">
        <h2>Allow camera and microphone</h2>
        <p>To go live, Goozio needs your camera and microphone. Turn them on in 4 taps:</p>
        <ol>{steps.map((t) => <li key={t}>{t}</li>)}</ol>
        {!ios && <p className="lv-inapp">No icon at the top? Goozio is open inside another app. Tap ⋮ at the top right, then Open in Chrome.</p>}
        <button type="button" className="lv-go" onClick={onRetry}>Try again</button>
        <button type="button" className="lv-blocked-x" onClick={onClose}>Not now</button>
      </div>
    </div>
  );
}
