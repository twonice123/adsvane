/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { focusStyle, focusText, type Focus } from "@/lib/data";
import { shrinkPhoto } from "@/lib/media";
import { removePhoto, saveFocus, uploadPhoto } from "@/app/dashboard/photo-actions";
import { removeMemberPic, saveMemberPic } from "@/app/me/actions";
import { useBackClose } from "@/lib/useBackClose";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// Edit profile picture, like Instagram: tap the picture (or "Edit picture"),
// pick from the gallery, move and pinch it in the circle, then Done.
// With `member`, it changes a personal account's picture instead of a business page's.
export default function ProfilePicEdit({ businessId, name, url, focus, member = false }: { businessId: string; name: string; url: string | null; focus: string | null; member?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState(false);
  const [file, setFile] = useState<{ f: File; src: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cancel = () => {
    if (file) URL.revokeObjectURL(file.src);
    setFile(null);
    setMenu(false);
  };
  // One Back step covers the menu and the framing screen after it.
  useBackClose(menu || !!file, cancel);

  const open = () => (url ? setMenu(true) : input.current?.click());

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return setMenu(false);
    if (!f.type.startsWith("image/")) return setErr("Please pick a photo.");
    setErr("");
    setFile({ f, src: URL.createObjectURL(f) });
  }

  async function done(fc: Focus) {
    if (!file) return;
    setBusy(true);
    try {
      if (member) {
        const fd = new FormData();
        fd.append("file", await shrinkPhoto(file.f, "logo"));
        fd.set("focus", focusText(fc));
        const r = await saveMemberPic(fd);
        if (r.error) throw new Error(r.error);
        cancel();
        router.refresh();
        setBusy(false);
        return;
      }
      const fd = new FormData();
      fd.set("business_id", businessId);
      fd.set("kind", "logo");
      fd.append("file", await shrinkPhoto(file.f, "logo"));
      const r = await uploadPhoto({}, fd);
      if (r.error) throw new Error(r.error);
      await saveFocus(businessId, "logo", focusText(fc));
      cancel();
      router.refresh();
    } catch (x) {
      setErr(x instanceof Error && x.message ? x.message : "Couldn't change the picture. Please try again.");
    }
    setBusy(false);
  }

  async function remove() {
    setMenu(false);
    setBusy(true);
    if (member) await removeMemberPic();
    else {
      const fd = new FormData();
      fd.set("business_id", businessId);
      fd.set("what", "logo");
      await removePhoto(fd);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="ppe">
      <button type="button" className="ppe-pic" onClick={open} aria-label={url ? "Edit profile picture" : "Add profile picture"} disabled={busy}>
        <span className="lg xl" aria-hidden="true">
          {url ? <img src={url} alt="" style={focusStyle(focus)} /> : name.trim().charAt(0).toUpperCase()}
        </span>
        {busy && <span className="ppe-busy"><span className="spin" aria-hidden="true" /></span>}
      </button>
      <button type="button" className="ppe-link" onClick={open} disabled={busy}>{url ? "Edit picture" : "Add picture"}</button>
      {err && <p className="err" role="alert">{err}</p>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden onChange={onPick} />

      {menu && !file && (
        <div className="pv-sheet-back ppe-back" onClick={(e) => e.target === e.currentTarget && setMenu(false)}>
          <div className="pv-sheet" role="dialog" aria-modal="true" aria-label="Profile picture">
            <button type="button" onClick={() => input.current?.click()}>New profile picture</button>
            <button type="button" className="bad" onClick={remove}>Remove current picture</button>
            <button type="button" className="muted" onClick={() => setMenu(false)}>Cancel</button>
          </div>
        </div>
      )}
      {file && (
        <Crop
          src={file.src}
          busy={busy}
          onCancel={cancel}
          onDone={done}
        />
      )}
    </div>
  );
}

// Full screen: the new photo in a circle. Drag with one finger, pinch with two.
function Crop({ src, busy, onCancel, onDone }: { src: string; busy: boolean; onCancel: () => void; onDone: (f: Focus) => void }) {
  const [f, setF] = useState<Focus>({ x: 50, y: 50, z: 1 });
  const box = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ f: Focus; mid: { x: number; y: number }; dist: number } | null>(null);
  const fRef = useRef(f);
  fRef.current = f;

  useEffect(() => {
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = o;
    };
  }, []);

  function snap() {
    const l = [...pts.current.values()];
    const mid = { x: l.reduce((s, p) => s + p.x, 0) / l.length, y: l.reduce((s, p) => s + p.y, 0) / l.length };
    start.current = { f: fRef.current, mid, dist: l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0 };
  }
  function down(e: React.PointerEvent) {
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {}
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    snap();
  }
  function move(e: React.PointerEvent) {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = start.current;
    const r = box.current?.getBoundingClientRect();
    if (!s || !r) return;
    const l = [...pts.current.values()];
    const mid = { x: l.reduce((a, p) => a + p.x, 0) / l.length, y: l.reduce((a, p) => a + p.y, 0) / l.length };
    const z = l.length > 1 && s.dist ? clamp((s.f.z * Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)) / s.dist, 1, 3) : s.f.z;
    const k = 140 / z;
    setF({ z, x: clamp(s.f.x - ((mid.x - s.mid.x) / r.width) * k, 0, 100), y: clamp(s.f.y - ((mid.y - s.mid.y) / r.height) * k, 0, 100) });
  }
  function up(e: React.PointerEvent) {
    pts.current.delete(e.pointerId);
    if (pts.current.size) snap();
    else start.current = null;
  }

  return (
    <div className="ppc" role="dialog" aria-modal="true" aria-label="Move and scale">
      <div className="ppc-top">
        <button type="button" onClick={onCancel} disabled={busy}>Cancel</button>
        <b>Move and scale</b>
        <button type="button" className="ppc-done" onClick={() => onDone(fRef.current)} disabled={busy}>{busy ? "Saving…" : "Done"}</button>
      </div>
      <div className="ppc-area">
        <div
          ref={box}
          className="ppc-circle"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onWheel={(e) => setF((v) => ({ ...v, z: clamp(v.z - e.deltaY * 0.002, 1, 3) }))}
        >
          <img src={src} alt="" draggable={false} style={focusStyle(f)} />
        </div>
      </div>
      <p className="ppc-hint">Drag to move · pinch to zoom</p>
    </div>
  );
}
