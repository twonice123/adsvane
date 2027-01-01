"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { play, type Link as VideoLink, type LiveComment, type LiveRow } from "@/lib/live";
import LiveStage, { Pic, Sheet } from "./LiveStage";
import GiftTray from "./GiftTray";

const REASONS: [string, string][] = [
  ["nudity", "Nudity or sexual content"],
  ["violence", "Violence or dangerous acts"],
  ["hate", "Hate or harassment"],
  ["minor", "A minor in danger"],
  ["scam", "Scam or fake giveaway"],
  ["copyright", "Someone else's content (copyright)"],
  ["other", "Something else"],
];

// When a live is over (or never started), say so, with a way to the host's page.
export function Ended({ name, pic, link }: { name: string; pic: string | null; link: string | null }) {
  return (
    <div className="lv lv-done" role="dialog" aria-modal="true" aria-label="Live ended">
      <div className="lv-done-card">
        <Pic src={pic} name={name} size={84} />
        <h2>This live has ended</h2>
        <p className="muted">{name} isn&apos;t live right now. Follow their page to catch the next one.</p>
        {link && <Link className="lv-go" href={link}>View profile</Link>}
        <Link className="lv-link" href="/explore">Back to Explore</Link>
      </div>
    </div>
  );
}

export default function LiveWatch({ live, me }: { live: LiveRow; me: string }) {
  const router = useRouter();
  const view = useRef<HTMLVideoElement>(null);
  const link = useRef<VideoLink | null>(null);
  const [status, setStatus] = useState(live.status);
  const [viewers, setViewers] = useState(live.viewer_count);
  const [hearts, setHearts] = useState(live.heart_count);
  const [commentsOn, setCommentsOn] = useState(live.comments_on);
  // The host stepped away (a call, another app): show "be right back" and reconnect when they return.
  const away0 = !!live.paused || (live.host_seen_at ? Date.now() - new Date(live.host_seen_at).getTime() > 45_000 : false);
  const [paused, setPaused] = useState(away0);
  const [tries, setTries] = useState(0);
  const seen = useRef(live.host_seen_at ? new Date(live.host_seen_at).getTime() : 0);
  const pausedFlag = useRef(!!live.paused);
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [note, setNote] = useState<string | null>("Connecting…");
  const [muted, setMuted] = useState(true);
  const [report, setReport] = useState(false);
  const [gifts, setGifts] = useState(false);
  const pending = useRef(0);

  // The video.
  useEffect(() => {
    if (!live.play_url || !view.current) return;
    let gone = false;
    play(live.play_url, view.current, (s) => {
      if (s === "connected") setNote(null);
      if (s === "disconnected" || s === "failed") setNote("Weak connection…");
    })
      .then((l) => (gone ? l.stop() : (link.current = l)))
      .catch(() => setNote("We can't play this live right now."));
    return () => {
      gone = true;
      link.current?.stop();
    };
  }, [live.play_url, tries]);

  // Comments so far, then everything as it happens.
  useEffect(() => {
    const sb = browserClient();
    sb.from("live_comments")
      .select("id, user_id, name, pic, body, created_at")
      .eq("live_id", live.id)
      .order("id", { ascending: false })
      .limit(30)
      .then(({ data }: { data: unknown }) => data && setComments((data as LiveComment[]).reverse()));
    const here = () =>
      sb.rpc("live_here", { p_live: live.id }).then(({ data }: { data: unknown }) => {
        if (typeof data !== "number") return;
        // -1: the host blocked this person, so the live closes for them.
        if (data < 0) return setStatus("ended");
        setViewers(data);
      });
    here();
    const t = setInterval(here, 20000);
    // The host's phone stops checking in when it loses signal or the browser closes without a goodbye.
    const watch = setInterval(() => {
      const gone = seen.current > 0 && Date.now() - seen.current > 50_000;
      setPaused(pausedFlag.current || gone);
    }, 10000);
    const flush = setInterval(() => {
      if (!pending.current) return;
      const n = pending.current;
      pending.current = 0;
      sb.rpc("live_hearts", { p_live: live.id, p_n: n }).then(() => {});
    }, 1500);
    const ch = sb
      .channel(`live-${live.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "live_comments", filter: `live_id=eq.${live.id}` }, (p: { new: unknown }) => {
        const c = p.new as LiveComment & { hidden: boolean };
        if (!c.hidden) setComments((l) => (l.some((x) => x.id === c.id) ? l : [...l.slice(-60), c]));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "live_comments", filter: `live_id=eq.${live.id}` }, (p: { new: unknown }) => {
        const c = p.new as LiveComment & { hidden: boolean };
        if (c.hidden) setComments((l) => l.filter((x) => x.id !== c.id));
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "lives", filter: `id=eq.${live.id}` }, (p: { new: unknown }) => {
        const l = p.new as LiveRow;
        setViewers(l.viewer_count);
        setHearts((h) => Math.max(h, l.heart_count));
        setCommentsOn(l.comments_on);
        if (l.host_seen_at) seen.current = new Date(l.host_seen_at).getTime();
        pausedFlag.current = !!l.paused;
        setPaused((was) => {
          const now = !!l.paused;
          // Back from a pause: the host's video starts again, so connect to it again.
          if (was && !now) setTimeout(() => setTries((n) => n + 1), 1500);
          return now;
        });
        if (l.status === "ended") setStatus("ended");
      })
      .subscribe();
    return () => {
      clearInterval(t);
      clearInterval(watch);
      clearInterval(flush);
      sb.removeChannel(ch);
    };
  }, [live.id]);

  useEffect(() => {
    if (status === "ended") link.current?.stop();
  }, [status]);

  if (status === "ended") return <Ended name={live.host_name} pic={live.host_pic} link={live.host_link} />;

  async function send(text: string) {
    const { data, error } = await browserClient().from("live_comments").insert({ live_id: live.id, user_id: me, body: text }).select("id, user_id, name, pic, body, created_at").single();
    if (data) {
      const c = data as LiveComment;
      setComments((l) => (l.some((x) => x.id === c.id) ? l : [...l.slice(-60), c]));
    }
    if (error) {
      setNote("Your comment couldn't be sent.");
      setTimeout(() => setNote(null), 2500);
    }
  }

  async function share() {
    const url = location.href;
    const text = `${live.host_name} is live on Goozio${live.title ? `: ${live.title}` : ""}`;
    if (navigator.share) await navigator.share({ url, text }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(url).catch(() => {});
      setNote("Link copied");
      setTimeout(() => setNote(null), 2000);
    }
  }

  const video = (
    <>
      <video ref={view} className="lv-video" playsInline autoPlay muted={muted} />
      {muted && (
        <button type="button" className="lv-unmute" onClick={() => setMuted(false)}>
          Tap for sound
        </button>
      )}
    </>
  );

  return (
    <LiveStage
      host={false}
      sound={!muted}
      video={video}
      hostName={live.host_name}
      hostPic={live.host_pic}
      title={live.title}
      viewers={viewers}
      comments={comments}
      commentsOn={commentsOn}
      burst={hearts}
      note={note}
      onClose={() => (history.length > 1 ? router.back() : router.replace("/explore"))}
      onSend={send}
      paused={paused}
      onHeart={() => {
        pending.current += 1;
        setHearts((h) => h + 1);
      }}
      onShare={share}
      onReport={() => setReport(true)}
      onGift={() => setGifts(true)}
    >
      {gifts && <GiftTray balance={0} onClose={() => setGifts(false)} />}
      {report && (
        <Sheet onClose={() => setReport(false)}>
          <h3>Report this live</h3>
          <p className="muted">Why are you reporting it? {live.host_name} won&apos;t know who reported.</p>
          {REASONS.map(([id, label]) => (
            <button
              type="button"
              key={id}
              className="lv-sheet-btn left"
              onClick={async () => {
                setReport(false);
                await browserClient().from("live_reports").insert({ live_id: live.id, reason: id });
                setNote("Thanks. We'll review this live.");
                setTimeout(() => setNote(null), 2500);
              }}
            >
              {label}
            </button>
          ))}
        </Sheet>
      )}
    </LiveStage>
  );
}
