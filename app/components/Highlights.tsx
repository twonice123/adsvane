"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Highlight } from "@/lib/highlights";
import type { Story } from "@/lib/stories";
import { uploadStoryFile } from "@/lib/storyUpload";
import { Viewer } from "./StoryPic";
import { Sheet } from "./ProfileButtons";
import {
  addToHighlight,
  createHighlight,
  deleteHighlight,
  removeHighlightItem,
  renameHighlight,
  storyArchive,
  type HlPick,
} from "@/app/dashboard/highlight-actions";

type Pick = { key: string; thumb: string; video: boolean; pick: HlPick };

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm";

// The row of highlight circles under the profile buttons (like Instagram).
// The owner gets a "New" circle first; visitors only see it when there are highlights.
export default function Highlights({
  businessId,
  name,
  logo,
  isOwner,
  highlights,
}: {
  businessId: string;
  name: string;
  logo: string | null;
  isOwner: boolean;
  highlights: Highlight[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Highlight | null>(null);
  const [making, setMaking] = useState<null | { addTo?: Highlight }>(null);
  const [renaming, setRenaming] = useState<Highlight | null>(null);
  const [err, setErr] = useState("");
  const row = useRef<HTMLDivElement>(null);

  // When there are more circles than fit, customers start in the middle so the first
  // and the last circle on screen are cut by the same amount (they slide to see the rest).
  // The owner starts at the left so the "New" circle is always in view.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const center = () => {
      el.classList.remove("hl-more");
      const over = el.scrollWidth > el.clientWidth;
      el.classList.toggle("hl-more", over);
      const extra = el.scrollWidth - el.clientWidth;
      el.scrollLeft = over && !isOwner ? extra / 2 : 0;
    };
    center();
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [highlights.length, isOwner]);

  if (!isOwner && highlights.length === 0) return null;
  return (
    <div className="hl">
      <div className="hl-row" ref={row} role="list" aria-label="Highlights">
        {isOwner && (
          <button type="button" className="hl-item" role="listitem" onClick={() => setMaking({})}>
            <span className="hl-circle hl-new" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </span>
            <span className="hl-t">New</span>
          </button>
        )}
        {highlights.map((h) => (
          <button key={h.id} type="button" className="hl-item" role="listitem" onClick={() => setOpen(h)} aria-label={`Watch highlight ${h.title}`}>
            <span className="hl-circle">
              {h.cover_url ? <img src={h.cover_url} alt="" loading="lazy" /> : <i>{h.title.slice(0, 1)}</i>}
            </span>
            <span className="hl-t">{h.title}</span>
          </button>
        ))}
      </div>
      {err && <p className="sp-msg err" role="status">{err}</p>}

      {open && (
        <Viewer
          stories={open.items}
          start={0}
          name={name}
          logo={logo}
          title={open.title}
          isOwner={isOwner}
          onClose={() => setOpen(null)}
          deleteText={open.title}
          deleteBtn="Remove this from highlight"
          onDelete={async (s) => {
            const r = await removeHighlightItem(businessId, s.id);
            if (r.error) setErr(r.error);
            setOpen(null);
            router.refresh();
          }}
          extra={() => (
            <>
              <button type="button" onClick={() => { const h = open; setOpen(null); setMaking({ addTo: h }); }}>Add photos or videos</button>
              <button type="button" onClick={() => { const h = open; setOpen(null); setRenaming(h); }}>Rename highlight</button>
              <button
                type="button"
                className="bad"
                onClick={async () => {
                  const r = await deleteHighlight(businessId, open.id);
                  if (r.error) setErr(r.error);
                  setOpen(null);
                  router.refresh();
                }}
              >
                Delete highlight
              </button>
            </>
          )}
        />
      )}
      {making && (
        <Maker
          businessId={businessId}
          addTo={making.addTo}
          onClose={() => setMaking(null)}
          onDone={() => {
            setMaking(null);
            router.refresh();
          }}
        />
      )}
      {renaming && (
        <Sheet title="Rename highlight" onClose={() => setRenaming(null)}>
          <NameForm
            initial={renaming.title}
            cover={renaming.cover_url}
            button="Save"
            onSave={async (t) => {
              const r = await renameHighlight(businessId, renaming.id, t);
              if (r.error) return r.error;
              setRenaming(null);
              router.refresh();
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

// Pick stories from your archive (or new photos/videos), then name the highlight.
function Maker({ businessId, addTo, onClose, onDone }: { businessId: string; addTo?: Highlight; onClose: () => void; onDone: () => void }) {
  const [archive, setArchive] = useState<Story[] | null>(null);
  const [uploads, setUploads] = useState<Pick[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [step, setStep] = useState<"pick" | "name">("pick");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    storyArchive(businessId).then(setArchive).catch(() => setArchive([]));
  }, [businessId]);

  const all: Pick[] = [
    ...uploads,
    ...(archive || []).map((s) => ({ key: s.id, thumb: s.poster_url || s.url, video: s.is_video, pick: { storyId: s.id } as HlPick })),
  ];
  const picks = chosen.map((k) => all.find((p) => p.key === k)).filter((p): p is Pick => !!p);
  const toggle = (k: string) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, 10);
    e.target.value = "";
    setErr("");
    for (const f of files) {
      setBusy("Uploading…");
      try {
        const up = await uploadStoryFile(businessId, f, "hl", (m) => setBusy(m || "Uploading…"));
        if ("error" in up) {
          setErr(up.error);
          continue;
        }
        const key = up.path;
        const thumb = URL.createObjectURL(f);
        const video = f.type.startsWith("video/");
        setUploads((u) => [{ key, thumb, video, pick: { path: up.path, poster: up.poster } }, ...u]);
        setChosen((c) => [...c, key]);
      } catch {
        setErr("Couldn't upload that. Please check your connection and try again.");
      }
    }
    setBusy("");
  }

  async function finish(title?: string) {
    setBusy("Saving…");
    const r = addTo
      ? await addToHighlight(businessId, addTo.id, picks.map((p) => p.pick))
      : await createHighlight(businessId, title || "", picks.map((p) => p.pick));
    setBusy("");
    if (r.error) return r.error;
    onDone();
  }

  if (step === "name") {
    return (
      <Sheet title="New highlight" onClose={onClose}>
        <NameForm initial="" cover={picks[0]?.thumb || null} button="Add" onSave={finish} />
      </Sheet>
    );
  }
  return (
    <Sheet title={addTo ? `Add to ${addTo.title}` : "New highlight"} onClose={onClose}>
      <p className="hl-help">Choose from your Quick posts, or add photos and videos from your gallery. Highlights stay on your profile until you remove them.</p>
      <div className="hl-grid">
        <button type="button" className="hl-tile hl-gal" onClick={() => input.current?.click()} disabled={!!busy}>
          {busy ? <span className="spin" aria-hidden="true" /> : (
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          )}
          <span>{busy || "Gallery"}</span>
        </button>
        {all.map((p) => {
          const n = chosen.indexOf(p.key);
          return (
            <button key={p.key} type="button" className={`hl-tile${n >= 0 ? " on" : ""}`} onClick={() => toggle(p.key)} aria-pressed={n >= 0}>
              <img src={p.thumb} alt="" loading="lazy" />
              {p.video && <i className="hl-vid" aria-hidden="true">▶</i>}
              <b className="hl-check" aria-hidden="true">{n >= 0 ? n + 1 : ""}</b>
            </button>
          );
        })}
      </div>
      {archive === null && <p className="muted" style={{ textAlign: "center" }}>Loading your Quick posts…</p>}
      {archive?.length === 0 && uploads.length === 0 && <p className="muted" style={{ textAlign: "center", fontSize: 14 }}>You have no Quick posts yet. Tap Gallery to add photos or videos.</p>}
      {err && <p className="err" role="alert">{err}</p>}
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={onFiles} />
      <button
        type="button"
        className="b hl-next"
        disabled={!picks.length || !!busy}
        onClick={async () => {
          if (!addTo) return setStep("name");
          const e = await finish();
          if (e) setErr(e);
        }}
      >
        {addTo ? `Add${picks.length ? ` (${picks.length})` : ""}` : "Next"}
      </button>
    </Sheet>
  );
}

function NameForm({ initial, cover, button, onSave }: { initial: string; cover: string | null; button: string; onSave: (t: string) => Promise<string | void> }) {
  const [t, setT] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="hl-name"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!t.trim()) return setErr("Please type a name.");
        setBusy(true);
        const r = await onSave(t);
        setBusy(false);
        if (r) setErr(r);
      }}
    >
      <span className="hl-circle hl-big">{cover ? <img src={cover} alt="" /> : null}</span>
      <label className="hl-lbl" htmlFor="hl-title">Highlight name</label>
      <input id="hl-title" value={t} onChange={(e) => setT(e.target.value)} maxLength={20} placeholder="Highlights" autoFocus />
      {err && <p className="err" role="alert">{err}</p>}
      <button type="submit" className="b hl-next" disabled={busy}>{busy ? "Saving…" : button}</button>
    </form>
  );
}
