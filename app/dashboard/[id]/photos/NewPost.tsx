"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import type { PostDetails } from "@/lib/drafts";
import HashtagSuggest from "./HashtagSuggest";
import { useBackClose } from "@/lib/useBackClose";

export type ShareTo = "" | "whatsapp" | "facebook" | "messages" | "copy";

type Place = { label: string };
type Sheet = "" | "place" | "link" | "audience" | "more" | "ideas" | "leave" | "preview";

const MAX_TITLE = 100;
const MAX_TEXT = 2200;

// Ready-made, professional caption starters. {name} becomes the business name.
const IDEAS = [
  "New work from {name}. Book your appointment today. Link in profile.",
  "Now taking bookings for this week. Send us a message to reserve your spot.",
  "Before and after. Every detail done with care by {name}.",
  "Limited availability this month. Contact us to schedule your visit.",
  "Thank you to our amazing clients for your continued support.",
  "Swipe to see the full result. Questions? Comment below and we will reply.",
];

const I = {
  back: <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  pin: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></svg>,
  link: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>,
  globe: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" /></svg>,
  lock: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" /></svg>,
  gear: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></svg>,
  share: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M14 5l6 6-6 6v-3.5c-5 0-8 1.5-10 5 .7-5.2 3.5-9.5 10-10.2z" /></svg>,
  chev: <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  bulb: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" /></svg>,
  up: <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" /><path d="M12 17V8m-4 4 4-4 4 4" fill="none" stroke="#8a3fb8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  draft: <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16M10 14h4" strokeLinecap="round" /></svg>,
  play: <svg viewBox="0 0 24 24" width="14" height="14" fill="#fff" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>,
  x: <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></svg>,
  check: <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="url(#npg)" /><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><defs><linearGradient id="npg" x1="0" x2="1"><stop offset="0" stopColor="#4c3a99" /><stop offset="1" stopColor="#d0468f" /></linearGradient></defs></svg>,
};

export const SHARE: { key: Exclude<ShareTo, "">; label: string; icon: React.ReactNode }[] = [
  { key: "whatsapp", label: "WhatsApp", icon: <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a9.4 9.4 0 0 0-8.1 14.2L2.6 21.5l4.9-1.3A9.4 9.4 0 1 0 12 2.5zm0 17.1c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3a7.7 7.7 0 1 1 6.7 3.6zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.3 6.3 0 0 1-3.1-2.7c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1c0 1.2.9 2.4 1 2.6.1.2 1.8 2.7 4.3 3.8 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.3z" /></svg> },
  { key: "facebook", label: "Facebook", icon: <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M13.5 21.5v-8h2.7l.4-3.2h-3.1V8.3c0-.9.3-1.5 1.6-1.5h1.6V4a22 22 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.3H7.6v3.2h2.7v8z" /></svg> },
  { key: "messages", label: "Messages", icon: <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 3.5c-5 0-9 3.4-9 7.6 0 2.4 1.3 4.5 3.3 5.9l-.7 3.5 3.6-2.1c.9.2 1.8.3 2.8.3 5 0 9-3.4 9-7.6s-4-7.6-9-7.6z" /></svg> },
  { key: "copy", label: "Copy link", icon: I.link },
];

/** The New post page: write the title and description, then set location, link, who can view, and more. */
export default function NewPost({
  businessId,
  files,
  urls,
  details,
  onChange,
  shareTo,
  onShareTo,
  onAdd,
  onRemove,
  onPost,
  onDraft,
  onDiscard,
  onBack,
}: {
  businessId: string;
  files: File[];
  urls: string[];
  details: PostDetails;
  onChange: (d: PostDetails) => void;
  shareTo: ShareTo;
  onShareTo: (s: ShareTo) => void;
  onAdd: (picked: File[]) => void;
  onRemove: (i: number) => void;
  onPost: () => void;
  onDraft: () => void;
  onDiscard: () => void;
  // Back to the screen before (the editor), keeping everything written here.
  onBack?: () => void;
}) {
  const d = details;
  const set = (p: Partial<PostDetails>) => onChange({ ...d, ...p });
  const [sheet, setSheet] = useState<Sheet>("");
  // The phone's Back closes an open sheet (location, link, preview…) first.
  useBackClose(!!sheet, () => setSheet(""));
  const [cur, setCur] = useState<number | null>(null);
  const [biz, setBiz] = useState<{ name: string; category?: string | null; city: string | null; state: string | null; country: string | null; website: string | null } | null>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const addInput = useRef<HTMLInputElement>(null);

  // The business's own city and website give quick picks for Location and Link.
  useEffect(() => {
    browserClient()
      .from("businesses")
      .select("name, category, city, state, country, website")
      .eq("id", businessId)
      .maybeSingle()
      .then(({ data }: { data: { name: string; category?: string | null; city: string | null; state: string | null; country: string | null; website: string | null } | null }) => data && setBiz(data));
  }, [businessId]);

  const recent = useMemo<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("gz-recent-places") || "[]").slice(0, 4);
    } catch {
      return [];
    }
  }, []);
  const placeChips = useMemo(() => {
    const out: string[] = [];
    const add = (s: string | null | undefined) => s && !out.includes(s) && out.push(s);
    if (biz?.city) {
      add(biz.city);
      add([biz.city, biz.state].filter(Boolean).join(", "));
      if (biz.name) add(`${biz.name}, ${biz.city}`);
    }
    recent.forEach(add);
    return out.slice(0, 5);
  }, [biz, recent]);

  // Put text where the cursor is in the description (# and @ buttons, caption ideas).
  function insert(s: string) {
    const el = text.current;
    const v = d.caption;
    const a = el ? el.selectionStart : v.length;
    const b = el ? el.selectionEnd : v.length;
    const lead = a > 0 && !/\s$/.test(v.slice(0, a)) ? " " : "";
    const next = (v.slice(0, a) + lead + s + v.slice(b)).slice(0, MAX_TEXT);
    set({ caption: next });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = Math.min(a + lead.length + s.length, next.length);
      el.setSelectionRange(pos, pos);
      setCur(pos);
    });
  }

  const hasContent = !!(d.title.trim() || d.caption.trim() || d.place || d.link);
  const audienceLabel = d.audience === "only_me" ? "Only you can view this post" : "Everyone can view this post";
  const host = (() => {
    try {
      return d.link ? new URL(/^https?:\/\//i.test(d.link) ? d.link : `https://${d.link}`).hostname.replace(/^www\./, "") : "";
    } catch {
      return d.link;
    }
  })();

  return (
    <div className="npw" role="dialog" aria-modal="true" aria-label="New post">
      <header className="npw-top">
        <button type="button" className="npw-ic" aria-label="Back" onClick={() => (onBack ? onBack() : hasContent ? setSheet("leave") : onDiscard())}>{I.back}</button>
        <h2>New post</h2>
        <button type="button" className="npw-prev" onClick={() => setSheet("preview")}>Preview</button>
      </header>

      <div className="npw-body">
        <div className="npw-media">
          {files.map((f, i) => (
            <div key={urls[i]} className="npw-thumb">
              {f.type.startsWith("video/") ? <video src={urls[i]} muted playsInline preload="metadata" /> : <img src={urls[i]} alt="" />}
              {f.type.startsWith("video/") && <span className="npw-vid">{I.play}</span>}
              {i === 0 && files.length > 1 && <span className="npw-cover">Cover</span>}
              {files.length > 1 && (
                <button type="button" className="npw-rm" aria-label="Remove" onClick={() => onRemove(i)}>{I.x}</button>
              )}
            </div>
          ))}
          {/* The + to add more shows only when several photos or videos were picked. One stays one. */}
          {files.length > 1 && files.length < 10 && (
            <button type="button" className="npw-add" aria-label="Add photos or videos" onClick={() => addInput.current?.click()}>
              <span>+</span>
            </button>
          )}
          <input
            ref={addInput}
            type="file"
            hidden
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm"
            onChange={(e) => {
              const picked = Array.from(e.target.files || []);
              e.target.value = "";
              if (picked.length) onAdd(picked.slice(0, 10 - files.length));
            }}
          />
        </div>

        <input
          className="npw-title"
          value={d.title}
          onChange={(e) => set({ title: e.target.value.slice(0, MAX_TITLE) })}
          placeholder="Add a title"
          aria-label="Title"
          maxLength={MAX_TITLE}
          enterKeyHint="next"
        />
        <textarea
          ref={text}
          className="npw-text"
          value={d.caption}
          onChange={(e) => { set({ caption: e.target.value.slice(0, MAX_TEXT) }); setCur(e.target.selectionStart); }}
          onSelect={(e) => setCur(e.currentTarget.selectionStart)}
          onFocus={(e) => setCur(e.currentTarget.selectionStart)}
          onBlur={() => setCur(null)}
          placeholder="Describe your post. A detailed description helps more customers find your work."
          aria-label="Description"
          maxLength={MAX_TEXT}
          rows={5}
        />
        {cur !== null && (
          <HashtagSuggest
            text={d.caption}
            cursor={cur}
            category={biz?.category}
            onPick={(start, end, tag) => {
              const add = `#${tag} `;
              const next = (d.caption.slice(0, start) + add + d.caption.slice(end).replace(/^[\p{L}\p{N}_]*\s?/u, "")).slice(0, MAX_TEXT);
              set({ caption: next });
              const pos = Math.min(start + add.length, next.length);
              setCur(pos);
              requestAnimationFrame(() => {
                text.current?.focus();
                text.current?.setSelectionRange(pos, pos);
              });
            }}
          />
        )}
        <div className="npw-tools">
          <button type="button" className="npw-chip sq" aria-label="Add a hashtag" onClick={() => insert("#")}>#</button>
          <button type="button" className="npw-chip sq" aria-label="Mention someone" onClick={() => insert("@")}>@</button>
          <button type="button" className="npw-chip" onClick={() => setSheet("ideas")}>{I.bulb} Caption ideas</button>
          <span className="npw-count" aria-live="polite">{d.caption.length}/{MAX_TEXT}</span>
        </div>

        <div className="npw-list">
          <button type="button" className="npw-row" onClick={() => setSheet("place")}>
            {I.pin}
            <span className="npw-lbl">{d.place ? <><b>Location</b><small>{d.place}</small></> : <b>Location</b>}</span>
            {I.chev}
          </button>
          {!d.place && placeChips.length > 0 && (
            <div className="npw-chips">
              {placeChips.map((p) => (
                <button key={p} type="button" className="npw-chip" onClick={() => set({ place: p })}>{p}</button>
              ))}
            </div>
          )}

          <button type="button" className="npw-row" onClick={() => setSheet("link")}>
            {I.link}
            <span className="npw-lbl">{d.link ? <><b>Link</b><small>{host}</small></> : <b>Add link</b>}</span>
            {I.chev}
          </button>

          <button type="button" className="npw-row" onClick={() => setSheet("audience")}>
            {d.audience === "only_me" ? I.lock : I.globe}
            <span className="npw-lbl"><b>{audienceLabel}</b></span>
            {I.chev}
          </button>

          <button type="button" className="npw-row" onClick={() => setSheet("more")}>
            {I.gear}
            <span className="npw-lbl">
              <b>More options</b>
              <small>{[d.allowComments ? "Comments on" : "Comments off", d.allowReposts ? "Reposts on" : "Reposts off"].join(" · ")}</small>
            </span>
            {I.chev}
          </button>

          <div className="npw-row npw-share">
            {I.share}
            <span className="npw-lbl"><b>Share to</b>{shareTo && <small>After posting</small>}</span>
            <div className="npw-shares">
              {SHARE.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={`npw-sh ${s.key}${shareTo === s.key ? " on" : ""}`}
                  aria-label={s.label}
                  aria-pressed={shareTo === s.key}
                  disabled={d.audience === "only_me"}
                  onClick={() => onShareTo(shareTo === s.key ? "" : s.key)}
                >
                  {s.icon}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="npw-foot">
        <button type="button" className="npw-drafts" onClick={onDraft}>{I.draft} Drafts</button>
        <button type="button" className="npw-post" onClick={onPost}>{I.up} Post</button>
      </div>

      {sheet && sheet !== "preview" && (
        <div className="npw-sb" onClick={(e) => e.target === e.currentTarget && setSheet("")}>
          <div className="npw-sheet" role="dialog" aria-modal="true">
            <span className="npw-grab" aria-hidden="true" />
            {sheet === "place" && <PlaceSheet value={d.place} chips={placeChips} onPick={(p) => { set({ place: p }); if (p) rememberPlace(p); setSheet(""); }} />}
            {sheet === "link" && <LinkSheet value={d.link} suggest={biz?.website || ""} onDone={(l) => { set({ link: l }); setSheet(""); }} />}
            {sheet === "audience" && (
              <>
                <h3>Who can view this post</h3>
                {([
                  ["everyone", I.globe, "Everyone", "Anyone on Goozio can see it on your profile, in Explore, Clips and search."],
                  ["only_me", I.lock, "Only me", "Only you and people you share access with can see it."],
                ] as const).map(([k, ic, t, s]) => (
                  <button key={k} type="button" className="npw-opt" aria-pressed={d.audience === k} onClick={() => { set({ audience: k }); if (k === "only_me") onShareTo(""); setSheet(""); }}>
                    {ic}
                    <span><b>{t}</b><small>{s}</small></span>
                    {d.audience === k ? I.check : <i className="npw-radio" />}
                  </button>
                ))}
              </>
            )}
            {sheet === "more" && (
              <>
                <h3>More options</h3>
                <Toggle label="Allow comments" sub="People can comment on this post." on={d.allowComments} set={(v) => set({ allowComments: v })} />
                <Toggle label="Allow reposts" sub="People can repost this to their page." on={d.allowReposts} set={(v) => set({ allowReposts: v })} />
                <button type="button" className="b npw-done" onClick={() => setSheet("")}>Done</button>
              </>
            )}
            {sheet === "ideas" && (
              <>
                <h3>Caption ideas</h3>
                <p className="muted npw-sub">Tap one to add it to your description. You can edit it after.</p>
                {IDEAS.map((t) => {
                  const line = t.replace("{name}", biz?.name || "our team");
                  return (
                    <button key={t} type="button" className="npw-idea" onClick={() => { insert(line); setSheet(""); }}>{line}</button>
                  );
                })}
              </>
            )}
            {sheet === "leave" && (
              <>
                <h3>Save this post as a draft?</h3>
                <p className="muted npw-sub">Drafts stay on this device until you post or delete them.</p>
                <button type="button" className="b npw-done" onClick={() => { setSheet(""); onDraft(); }}>Save draft</button>
                <button type="button" className="npw-bad" onClick={() => { setSheet(""); onDiscard(); }}>Discard post</button>
                <button type="button" className="npw-cancel" onClick={() => setSheet("")}>Keep editing</button>
              </>
            )}
          </div>
        </div>
      )}

      {sheet === "preview" && (
        <div className="npw-pv" role="dialog" aria-modal="true" aria-label="Preview">
          <button type="button" className="npw-pv-x" aria-label="Close preview" onClick={() => setSheet("")}>{I.x}</button>
          {files[0]?.type.startsWith("video/") ? <video src={urls[0]} autoPlay loop playsInline muted={false} /> : <img src={urls[0]} alt="" />}
          <div className="npw-pv-info">
            {biz && <b>{biz.name}</b>}
            {d.place && <small>{d.place}</small>}
            {d.title && <strong>{d.title}</strong>}
            {d.caption && <p>{d.caption}</p>}
            {host && <span className="npw-pv-link">{I.link} {host}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

function rememberPlace(p: string) {
  try {
    const list: string[] = JSON.parse(localStorage.getItem("gz-recent-places") || "[]");
    localStorage.setItem("gz-recent-places", JSON.stringify([p, ...list.filter((x) => x !== p)].slice(0, 6)));
  } catch {
    /* private mode */
  }
}

function Toggle({ label, sub, on, set }: { label: string; sub: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label className="npw-tog">
      <span><b>{label}</b><small>{sub}</small></span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

function PlaceSheet({ value, chips, onPick }: { value: string; chips: string[]; onPick: (p: string) => void }) {
  const [q, setQ] = useState(value);
  const [found, setFound] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 3 || t === value) return setFound([]);
    setBusy(true);
    const ctl = new AbortController();
    const h = setTimeout(() => {
      fetch(`/api/places?world=1&q=${encodeURIComponent(t)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((r: Place[]) => setFound(r))
        .catch(() => {})
        .finally(() => setBusy(false));
    }, 250);
    return () => {
      clearTimeout(h);
      ctl.abort();
    };
  }, [q, value]);
  return (
    <>
      <h3>Add location</h3>
      <div className="npw-search">
        {I.pin}
        <input value={q} onChange={(e) => setQ(e.target.value.slice(0, 160))} placeholder="Search for a place or address" aria-label="Search locations" autoFocus enterKeyHint="done" onKeyDown={(e) => e.key === "Enter" && q.trim() && onPick(q.trim())} />
      </div>
      <div className="npw-places">
        {busy && <p className="muted npw-sub">Searching…</p>}
        {found.map((p) => (
          <button key={p.label} type="button" className="npw-place" onClick={() => onPick(p.label)}>{I.pin}<span>{p.label}</span></button>
        ))}
        {!found.length && !busy && chips.map((p) => (
          <button key={p} type="button" className="npw-place" onClick={() => onPick(p)}>{I.pin}<span>{p}</span></button>
        ))}
        {q.trim() && !found.some((p) => p.label === q.trim()) && !(found.length === 0 && chips.includes(q.trim())) && (
          <button type="button" className="npw-place" onClick={() => onPick(q.trim())}>{I.pin}<span>Use “{q.trim()}”</span></button>
        )}
      </div>
      {value && <button type="button" className="npw-bad" onClick={() => onPick("")}>Remove location</button>}
    </>
  );
}

function LinkSheet({ value, suggest, onDone }: { value: string; suggest: string; onDone: (l: string) => void }) {
  const [v, setV] = useState(value);
  const [err, setErr] = useState("");
  function save() {
    const t = v.trim();
    if (!t) return onDone("");
    const full = /^https?:\/\//i.test(t) ? t : `https://${t}`;
    try {
      const u = new URL(full);
      if (!u.hostname.includes(".")) throw new Error();
      onDone(full);
    } catch {
      setErr("Enter a valid web address, for example https://yourwebsite.com");
    }
  }
  return (
    <>
      <h3>Add link</h3>
      <p className="muted npw-sub">People can open this link straight from your post: a booking page, online store or website.</p>
      <div className="npw-search">
        {I.link}
        <input type="url" inputMode="url" value={v} onChange={(e) => { setV(e.target.value); setErr(""); }} placeholder="https://" aria-label="Link" autoFocus autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" onKeyDown={(e) => e.key === "Enter" && save()} />
      </div>
      {err && <p className="err">{err}</p>}
      {suggest && !v && (
        <button type="button" className="npw-place" onClick={() => setV(suggest)}>{I.globe}<span>Use your website: {suggest}</span></button>
      )}
      <button type="button" className="b npw-done" onClick={save}>Save</button>
      {value && <button type="button" className="npw-bad" onClick={() => onDone("")}>Remove link</button>}
    </>
  );
}
