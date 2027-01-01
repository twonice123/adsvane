"use client";
import { useRouter } from "next/navigation";
import { saveLastPick } from "@/lib/lastPick";
import { useEffect, useRef, useState } from "react";
import { addVideo, uploadPhoto, type PhotoState } from "../../photo-actions";
import { browserClient } from "@/lib/supabase/client";
import { useBackSteps } from "@/lib/useBackClose";
import { PHOTO_BUCKET } from "@/lib/data";
import MediaEditor from "./MediaEditor";
import CameraCapture from "./CameraCapture";
import { LIVE_ON } from "@/lib/flags";
import { compressVideo, shrinkPhoto } from "@/lib/media";
import { MAX_VIDEO_SECONDS, runEngine } from "@/lib/videoEngine";
import { clearSound } from "@/lib/useSound";
import { uploadFile } from "@/lib/upload";
import NewPost, { type ShareTo } from "./NewPost";
import { EMPTY_DETAILS, deleteDraft, draftFiles, listDrafts, saveDraft, type Draft, type PostDetails } from "@/lib/drafts";

const MAX_SECONDS = MAX_VIDEO_SECONDS;
const MAX_VIDEO_MB = 50;
// What we keep after making it smaller.
const MAX_STORED_MB = 50;
const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

// How long a video is, and a still picture from its first moment.
function inspectVideo(file: File): Promise<{ seconds: number; poster: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    let seconds = NaN;
    const done = (poster: Blob | null) => {
      URL.revokeObjectURL(url);
      resolve({ seconds, poster });
    };
    v.onloadedmetadata = () => {
      seconds = v.duration;
      v.currentTime = Math.min(0.1, (v.duration || 1) / 2);
    };
    v.onseeked = () => {
      try {
        const scale = Math.min(1, 1080 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * scale);
        c.height = Math.round(v.videoHeight * scale);
        c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        c.toBlob((b) => done(b), "image/jpeg", 0.82);
      } catch {
        done(null);
      }
    };
    v.onerror = () => done(null);
    setTimeout(() => done(null), 15000);
    v.src = url;
  });
}

export default function PhotoUpload({
  businessId,
  kind,
  label,
  multiple = false,
  className = "b",
  wrapClass = "",
  ariaLabel,
  postTrigger = false,
  openRef,
  onPosted,
}: {
  businessId: string;
  kind: "logo" | "cover" | "gallery";
  label: string;
  multiple?: boolean;
  className?: string;
  wrapClass?: string;
  ariaLabel?: string;
  /** The phone's bottom + button opens this picker (and ?post=1 opens it on arrival). */
  postTrigger?: boolean;
  /** Lets another button (the phone's bottom +) open this picker. */
  openRef?: React.MutableRefObject<(() => void) | null>;
  onPosted?: () => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<PhotoState>({});
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState("");
  // Upload progress (0-100) while a post is sending, and the post to send again after a failure.
  const [pct, setPct] = useState(-1);
  const [retry, setRetry] = useState<{ files: File[]; d: PostDetails; share: ShareTo; fromDraft: string } | null>(null);

  const [pending2, setPending2] = useState<{ files: File[]; urls: string[] } | null>(null);
  const [details, setDetails] = useState<PostDetails>(EMPTY_DETAILS);
  const [shareTo, setShareTo] = useState<ShareTo>("");
  // After posting: offer to share the new post where they chose.
  const [shareNow, setShareNow] = useState<{ to: ShareTo; url: string; text: string } | null>(null);
  // Drafts saved on this phone; draftId is the one open now (removed once posted).
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draftId, setDraftId] = useState("");
  // The posting screens, in order (camera, drafts, editor, New post). Each one is a step of the
  // phone's Back button, so Back goes to the screen before, like Instagram and TikTok.
  type Screen = "cam" | "drafts" | "edit" | "post";
  const [trail, setTrail] = useState<Screen[]>([]);
  const top = trail[trail.length - 1] || "";
  const go = (s: Screen) => setTrail((t) => [...t.filter((x) => x !== s), s]);
  const back = () => setTrail((t) => t.slice(0, -1));
  const closeAll = () => setTrail([]);
  // A sound picked with "Use this sound" lasts until the posting screens close.
  const wasOpen = useRef(false);
  const cameBack = useRef(false);
  useEffect(() => {
    if (trail.length) wasOpen.current = true;
    else if (wasOpen.current) {
      wasOpen.current = false;
      clearSound();
      window.dispatchEvent(new Event("gz:postclose"));
      // Opened from another page ("Use this sound"): closing goes back to that page.
      if (cameBack.current) {
        cameBack.current = false;
        if (history.state?.avStep) window.addEventListener("popstate", () => history.back(), { once: true });
        else history.back();
      }
    }
  }, [trail.length]);
  const showDrafts = top === "drafts";
  const setShowDrafts = (v: boolean) => (v ? go("drafts") : setTrail((t) => (t[t.length - 1] === "drafts" ? t.slice(0, -1) : t)));
  // One photo or video opens the editor first (text, stickers, music, voice, captions).
  const [editing, setEditing] = useState<File | null>(null);
  const soundOf = useRef(new WeakMap<File, { id?: string; title: string; pic?: string }>());
  const edited = useRef(new WeakSet<File>());
  // Posts start at the in-app camera (record or take a photo), with a gallery button.
  const cam = top === "cam";
  const setCam = (v: boolean) => (v ? setTrail(["cam"]) : setTrail((t) => (t[t.length - 1] === "cam" ? t.slice(0, -1) : t)));
  const pick = () => input.current?.click();
  const hasCam = () => typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function";
  // Posts open straight into the full-screen camera (Upload and Drafts are inside it).
  const start = () => {
    if (kind !== "gallery") return pick();
    listDrafts(businessId).then(setDrafts);
    if (hasCam()) setCam(true);
    else pick();
  };

  // Checks picked files; returns an error message, or "" when they're fine.
  function problem(picked: File[]) {
    const vids = picked.filter((f) => f.type.startsWith("video/"));
    if (vids.length && kind !== "gallery") return "Please pick a photo here.";
    if (vids.some((f) => !VIDEO_EXT[f.type])) return "Please use an MP4 or MOV video.";
    if (vids.some((f) => f.size > MAX_VIDEO_MB * 1024 * 1024)) return `That video is too big. Videos can be up to ${MAX_VIDEO_MB} MB.`;
    return "";
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (!picked.length) return;
    const vids = picked.filter((f) => f.type.startsWith("video/"));
    if (vids.length && kind !== "gallery") {
      setState({ error: "Please pick a photo here." });
      return;
    }
    if (vids.some((f) => !VIDEO_EXT[f.type])) {
      setState({ error: "Please use an MP4 or MOV video." });
      return;
    }
    if (vids.some((f) => f.size > MAX_VIDEO_MB * 1024 * 1024)) {
      setState({ error: `That video is too big. Videos can be up to ${MAX_VIDEO_MB} MB.` });
      return;
    }
    // Work photos: write a caption first, like a social post.
    if (kind === "gallery") {
      saveLastPick(picked[0]);
      setDetails(EMPTY_DETAILS);
      setShareTo("");
      setDraftId("");
      setShareNow(null);
      if (picked.length === 1) {
        setEditing(picked[0]);
        return go("edit");
      }
      setTrail((t) => t.filter((x) => x !== "edit"));
      setPending2({ files: picked, urls: picked.map((f) => URL.createObjectURL(f)) });
      go("post");
      return;
    }
    send(picked, EMPTY_DETAILS);
  }

  useBackSteps(trail.length, (n) => setTrail((t) => t.slice(0, n)));
  // A screen that is no longer in the trail lets go of what it held.
  useEffect(() => {
    if (!trail.includes("edit") && editing) setEditing(null);
    if (!trail.includes("post") && pending2) cancelPost();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trail]);

  useEffect(() => {
    if (!openRef) return;
    openRef.current = start;
    return () => {
      openRef.current = null;
    };
  }, [openRef]);

  useEffect(() => {
    if (!postTrigger) return;
    const open = start;
    window.addEventListener("av:newpost", open);
    document.body.dataset.canPost = "1";
    const u = new URL(location.href);
    if (u.searchParams.get("post") === "1") {
      u.searchParams.delete("post");
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      try {
        cameBack.current = sessionStorage.getItem("gz-post-back") === "1";
        sessionStorage.removeItem("gz-post-back");
      } catch {}
      open();
    }
    return () => {
      window.removeEventListener("av:newpost", open);
      delete document.body.dataset.canPost;
    };
  }, [postTrigger]);

  function cancelPost() {
    pending2?.urls.forEach((u) => URL.revokeObjectURL(u));
    setPending2(null);
  }

  // Leaving the page while a post is still sending would stop it, so the phone asks first.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function send(picked: File[], d: PostDetails, share: ShareTo = "", fromDraft = "") {
    const original = picked;
    setBusy(true);
    setState({});
    setRetry(null);
    setPct(-1);
    // Make big videos smaller first (Instagram size), starting right away while the tap still counts.
    const out: File[] = [];
    for (const f of picked) {
      if (!f.type.startsWith("video/") || edited.current.has(f)) {
        out.push(f);
        continue;
      }
      const prog = (pct: number) => setStage(`Making your video smaller… ${pct}%`);
      const fast = await runEngine({ file: f, onProgress: prog });
      const r = fast ? { file: fast, changed: fast !== f } : await compressVideo(f, prog, MAX_SECONDS);
      setStage("");
      if (r.changed) edited.current.add(r.file);
      out.push(r.file);
    }
    if (out.some((f) => f.type.startsWith("video/") && f.size > MAX_STORED_MB * 1024 * 1024)) {
      setState({ error: `That video is too big to post (over ${MAX_STORED_MB} MB). Try a shorter or smaller video.` });
      setBusy(false);
      return;
    }
    picked = out;
    // Check video lengths first, so nothing is posted if one is too long.
    const info = new Map<File, { seconds: number; poster: Blob | null }>();
    for (const f of picked) {
      if (!f.type.startsWith("video/")) continue;
      const i = await inspectVideo(f);
      // Videos made in our editor are already 3 minutes or less (their length can read as unknown).
      if (edited.current.has(f)) {
        info.set(f, i);
        continue;
      }
      if (!(i.seconds <= MAX_SECONDS + 0.5)) {
        setState({ error: Number.isFinite(i.seconds) ? `Videos can be up to ${MAX_SECONDS / 60} minutes. That one is ${Math.round(i.seconds / 60)} minutes. Post it on its own to cut it, or pick a shorter one.` : "We couldn't read that video. Please try an MP4 or MOV video." });
        setBusy(false);
        return;
      }
      info.set(f, i);
    }
    // Several files posted together share a post id, in the order picked.
    const postId = picked.length > 1 && kind === "gallery" ? crypto.randomUUID() : "";
    let start = 0;
    let r: PhotoState = {};
    let firstId = "";
    let batch: File[] = [];
    const base = () => {
      const b = new FormData();
      b.set("business_id", businessId);
      if (d.caption.trim()) b.set("caption", d.caption.trim());
      if (d.title.trim()) b.set("title", d.title.trim());
      if (d.place.trim()) b.set("place", d.place.trim());
      if (d.link.trim()) b.set("link_url", d.link.trim());
      b.set("audience", d.audience);
      b.set("allow_comments", d.allowComments ? "1" : "0");
      b.set("allow_reposts", d.allowReposts ? "1" : "0");
      if (postId) {
        b.set("post_id", postId);
        b.set("start", String(start));
      }
      return b;
    };
    const flush = async () => {
      if (!batch.length) return;
      const b = base();
      b.set("kind", kind);
      for (const f of batch) b.append("file", await shrinkPhoto(f, kind));
      try {
        r = await uploadPhoto({}, b);
        if (!firstId && r.id) firstId = r.id;
      } catch {
        r = { error: "Couldn't upload the photo. Please check your connection and try again." };
      }
      start += batch.length;
      batch = [];
    };
    for (const f of picked) {
      if (r.error) break;
      if (!f.type.startsWith("video/")) {
        batch.push(f);
        if (batch.length === 4) await flush();
        continue;
      }
      await flush();
      if (r.error) break;
      // Videos go straight from the phone to storage (they're too big for our server).
      const id = crypto.randomUUID();
      const path = `${businessId}/gallery-${id}.${VIDEO_EXT[f.type]}`;
      const poster = info.get(f)?.poster;
      const posterPath = poster ? `${businessId}/gallery-${id}.jpg` : "";
      try {
        setStage("Posting your video…");
        setPct(0);
        await uploadFile(PHOTO_BUCKET, path, f, f.type, setPct);
        if (poster) await uploadFile(PHOTO_BUCKET, posterPath, poster, "image/jpeg").catch(() => {});
        setPct(-1);
        setStage("Almost done…");
        const b = base();
        b.set("path", path);
        if (posterPath) b.set("poster", posterPath);
        const snd = soundOf.current.get(f);
        if (snd?.id) b.set("sound_id", snd.id);
        if (snd?.title) b.set("sound_title", snd.title);
        if (snd?.pic) b.set("sound_pic", snd.pic);
        r = await addVideo(b);
        if (!firstId && r.id) firstId = r.id;
      } catch (e) {
        console.error("video upload", e);
        r = { error: e instanceof Error && e.message === "signed-out" ? "You were logged out. Please log in again, then post." : "Your video didn't post. Please check your connection and tap Try again." };
      }
      setPct(-1);
      setStage("");
      start += 1;
    }
    if (!r.error) await flush();
    // Keep the post so one tap sends it again.
    if (r.error && kind === "gallery") setRetry({ files: original, d, share, fromDraft });
    setState(r.error ? r : kind === "gallery" ? { ok: d.audience === "only_me" ? "Posted. Only you can see it." : picked.length > 1 ? `Posted ${picked.length} as one post.` : "Posted." } : r);
    setBusy(false);
    if (!r.error && fromDraft) deleteDraft(fromDraft);
    if (!r.error && share && firstId) {
      const { data } = await browserClient().from("businesses").select("slug, name").eq("id", businessId).maybeSingle();
      if (data) setShareNow({ to: share, url: `${location.origin}/b/${data.slug}?photo=${firstId}`, text: d.title.trim() || d.caption.trim().slice(0, 120) || `See this from ${data.name} on Goozio` });
    }
    if (!r.error && onPosted) onPosted();
    else router.refresh();
  }

  const working = busy;
  return (
    <div className={`upl ${wrapClass}`}>
      <input ref={input} type="file" accept={kind === "gallery" ? "image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp,image/heic,image/heif"} multiple={multiple} onChange={onPick} hidden />
      <button type="button" className={className} disabled={working} onClick={start} aria-label={ariaLabel} aria-busy={working}>
        {working ? (label === "+" ? <span className="spin" aria-hidden="true" /> : kind === "gallery" ? stage || "Posting…" : "Uploading…") : label}
      </button>
      {cam && (
        <CameraCapture
          onClose={() => setCam(false)}
          onGallery={pick}
          onLive={LIVE_ON ? () => router.push("/live/go") : undefined}
          drafts={drafts.length}
          onDrafts={() => setShowDrafts(true)}
          onShot={(f) => {
            // Videos recorded here are already 3 minutes or less.
            edited.current.add(f);
            setEditing(f);
            go("edit");
          }}
        />
      )}
      {editing && trail.includes("edit") && (
        <MediaEditor
          hidden={top !== "edit"}
          key={`${editing.name}-${editing.lastModified}`}
          file={editing}
          businessId={businessId}
          onCancel={back}
          onDone={(f, wasEdited, snd) => {
            if (wasEdited) edited.current.add(f);
            if (snd) soundOf.current.set(f, snd);
            // The editor stays open underneath, so Back from New post returns to it with the edits.
            pending2?.urls.forEach((u) => URL.revokeObjectURL(u));
            setPending2({ files: [f], urls: [URL.createObjectURL(f)] });
            go("post");
          }}
        />
      )}
      {pending2 && top === "post" && (
        <NewPost
          onBack={trail.length > 1 && trail[trail.length - 2] !== "cam" ? back : undefined}
          businessId={businessId}
          files={pending2.files}
          urls={pending2.urls}
          details={details}
          onChange={setDetails}
          shareTo={shareTo}
          onShareTo={setShareTo}
          onAdd={(more) => {
            const bad = problem(more);
            if (bad) return setState({ error: bad });
            setState({});
            setPending2((p) => (p ? { files: [...p.files, ...more], urls: [...p.urls, ...more.map((f) => URL.createObjectURL(f))] } : p));
          }}
          onRemove={(i) =>
            setPending2((p) => {
              if (!p) return p;
              URL.revokeObjectURL(p.urls[i]);
              return { files: p.files.filter((_, k) => k !== i), urls: p.urls.filter((_, k) => k !== i) };
            })
          }
          onDiscard={closeAll}
          onDraft={async () => {
            const files = pending2.files;
            const id = draftId || crypto.randomUUID();
            try {
              await saveDraft({
                id,
                businessId,
                savedAt: Date.now(),
                files: files.map((f) => ({ blob: f, name: f.name, type: f.type, edited: edited.current.has(f) })),
                details,
              });
              closeAll();
              setState({ ok: "Saved to drafts. Tap + then Drafts to finish it." });
            } catch {
              setState({ error: "Couldn't save the draft on this device. Please try again." });
            }
          }}
          onPost={() => {
            const files = pending2.files;
            const d = details;
            const share = shareTo;
            const fromDraft = draftId;
            closeAll();
            send(files, d, share, fromDraft);
          }}
        />
      )}
      {showDrafts && (
        <div className="sh-back" role="dialog" aria-modal="true" aria-label="Drafts" onClick={(e) => e.target === e.currentTarget && setShowDrafts(false)}>
          <div className="sh-box npw-drafts-box">
            <div className="sh-top">
              <h2>Drafts</h2>
              <button type="button" className="sh-x" onClick={() => setShowDrafts(false)} aria-label="Close">✕</button>
            </div>
            {drafts.length === 0 && <p className="muted">No drafts yet. Tap Drafts on the New post page to save one.</p>}
            <div className="npw-dlist">
              {drafts.map((dr) => (
                <DraftTile
                  key={dr.id}
                  draft={dr}
                  onOpen={() => {
                    const list = draftFiles(dr);
                    list.forEach((x) => x.edited && edited.current.add(x.file));
                    setDetails(dr.details);
                    setShareTo("");
                    setDraftId(dr.id);
                    setShareNow(null);
                    setPending2({ files: list.map((x) => x.file), urls: list.map((x) => URL.createObjectURL(x.file)) });
                    go("post");
                  }}
                  onDelete={async () => {
                    await deleteDraft(dr.id);
                    setDrafts((l) => l.filter((x) => x.id !== dr.id));
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
      {shareNow && !working && (
        <div className="npw-shared" role="status">
          <span>Your post is live.</span>
          <button
            type="button"
            className="b"
            onClick={async () => {
              const { to, url, text } = shareNow;
              const enc = encodeURIComponent;
              if (to === "whatsapp") window.open(`https://wa.me/?text=${enc(`${text} ${url}`)}`, "_blank", "noopener");
              else if (to === "facebook") window.open(`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, "_blank", "noopener");
              else if (to === "messages") location.href = `sms:?&body=${enc(`${text} ${url}`)}`;
              else {
                try {
                  await navigator.clipboard.writeText(url);
                  setState({ ok: "Link copied. Paste it anywhere to share." });
                } catch {
                  setState({ error: "Couldn't copy the link." });
                }
              }
              setShareNow(null);
            }}
          >
            {shareNow.to === "whatsapp" ? "Share to WhatsApp" : shareNow.to === "facebook" ? "Share to Facebook" : shareNow.to === "messages" ? "Share in Messages" : "Copy link"}
          </button>
          <button type="button" className="sh-x" aria-label="Dismiss" onClick={() => setShareNow(null)}>✕</button>
        </div>
      )}
      {kind === "gallery" && working ? (
        <div className="upl-toast" role="status">
          <span className="spin" aria-hidden="true" />
          <div className="upl-toast-main">
            <b>{stage || "Posting…"}{pct >= 0 ? ` ${pct}%` : ""}</b>
            <small>Keep this screen open until it's posted.</small>
            {pct >= 0 && <i className="upl-bar"><i style={{ width: `${pct}%` }} /></i>}
          </div>
        </div>
      ) : kind === "gallery" && state.error ? (
        <div className="upl-toast upl-toast-err" role="alert">
          <div className="upl-toast-main"><b>{state.error}</b></div>
          {retry && (
            <button type="button" className="b" onClick={() => send(retry.files, retry.d, retry.share, retry.fromDraft)}>Try again</button>
          )}
          <button type="button" className="sh-x" aria-label="Dismiss" onClick={() => { setState({}); setRetry(null); }}>✕</button>
        </div>
      ) : (
        working && stage && <p className="okline" role="status">{stage}</p>
      )}
      {state.error && !working && kind !== "gallery" && <p className="err" role="alert">{state.error}</p>}
      {state.ok && !working && (kind === "gallery" ? <div key={state.ok + String(Date.now())} className="upl-toast upl-toast-ok" role="status"><div className="upl-toast-main"><b>{state.ok}</b></div></div> : <p className="okline" role="status">{state.ok}</p>)}
    </div>
  );
}

// One saved draft: its first photo or video, title, and when it was saved.
function DraftTile({ draft, onOpen, onDelete }: { draft: Draft; onOpen: () => void; onDelete: () => void }) {
  const first = draft.files[0];
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!first) return;
    const u = URL.createObjectURL(first.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [first]);
  const when = new Date(draft.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div className="npw-dtile">
      <button type="button" className="npw-dopen" onClick={onOpen}>
        {url && (first.type.startsWith("video/") ? <video src={url} muted playsInline preload="metadata" /> : <img src={url} alt="" />)}
        <span className="npw-dmeta">
          <b>{draft.details.title || draft.details.caption.slice(0, 40) || "Untitled draft"}</b>
          <small>{draft.files.length > 1 ? `${draft.files.length} items · ` : ""}Saved {when}</small>
        </span>
      </button>
      <button type="button" className="npw-ddel" onClick={onDelete} aria-label="Delete draft">Delete</button>
    </div>
  );
}
