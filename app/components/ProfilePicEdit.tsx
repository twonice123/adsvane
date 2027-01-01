/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { focusStyle } from "@/lib/data";
import { cropSquare } from "@/lib/media";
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

  async function done(c: Cut) {
    if (!file) return;
    setBusy(true);
    try {
      if (member) {
        const fd = new FormData();
        fd.append("file", await cropSquare(file.f, c.cx, c.cy, c.z));
        fd.set("focus", CENTER);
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
      fd.append("file", await cropSquare(file.f, c.cx, c.cy, c.z));
      const r = await uploadPhoto({}, fd);
      if (r.error) throw new Error(r.error);
      await saveFocus(businessId, "logo", CENTER);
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

// The saved picture is already cut to what was inside the circle, so it is shown centered.
const CENTER = "50 50 1";
// Where the circle sits on the photo: its center (share of width/height) and the zoom.
type Cut = { cx: number; cy: number; z: number };

// Full screen: the new photo in a circle. Drag in any direction with one or two fingers,
// pinch to zoom. The photo always fills the circle (no empty edges).
function Crop({ src, busy, onCancel, onDone }: { src: string; busy: boolean; onCancel: () => void; onDone: (c: Cut) => void }) {
  const [c, setC] = useState<Cut>({ cx: 0.5, cy: 0.5, z: 1 });
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [S, setS] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ c: Cut; mid: { x: number; y: number }; dist: number } | null>(null);
  const cRef = useRef(c);
  cRef.current = c;

  useEffect(() => {
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const measure = () => setS(box.current?.clientWidth || 0);
    measure();
    window.addEventListener("resize", measure);
    return () => {
      document.body.style.overflow = o;
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Size of the photo on screen at zoom z (its short side fills the circle at z = 1).
  const size = (z: number) => {
    if (!nat || !S) return { W: 1, H: 1 };
    const b = (S / Math.min(nat.w, nat.h)) * z;
    return { W: nat.w * b, H: nat.h * b };
  };
  // Keep the circle inside the photo.
  const fit = (v: Cut): Cut => {
    const { W, H } = size(v.z);
    const hx = Math.min(0.5, S / 2 / W), hy = Math.min(0.5, S / 2 / H);
    return { z: v.z, cx: clamp(v.cx, hx, 1 - hx), cy: clamp(v.cy, hy, 1 - hy) };
  };

  function snap() {
    const l = [...pts.current.values()];
    const mid = { x: l.reduce((s, p) => s + p.x, 0) / l.length, y: l.reduce((s, p) => s + p.y, 0) / l.length };
    start.current = { c: cRef.current, mid, dist: l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0 };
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
    if (!s || !nat || !S) return;
    const l = [...pts.current.values()];
    const mid = { x: l.reduce((a, p) => a + p.x, 0) / l.length, y: l.reduce((a, p) => a + p.y, 0) / l.length };
    const z = l.length > 1 && s.dist ? clamp((s.c.z * Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)) / s.dist, 1, 4) : s.c.z;
    const { W, H } = size(z);
    // The photo follows the fingers: moving right shows more of the left side, and so on.
    setC(fit({ z, cx: s.c.cx - (mid.x - s.mid.x) / W, cy: s.c.cy - (mid.y - s.mid.y) / H }));
  }
  function up(e: React.PointerEvent) {
    pts.current.delete(e.pointerId);
    if (pts.current.size) snap();
    else start.current = null;
  }

  const { W, H } = size(c.z);
  const ready = !!nat && !!S;

  return (
    <div className="ppc" role="dialog" aria-modal="true" aria-label="Move and scale">
      <div className="ppc-top">
        <button type="button" onClick={onCancel} disabled={busy}>Cancel</button>
        <b>Move and scale</b>
        <button type="button" className="ppc-done" onClick={() => onDone(fit(cRef.current))} disabled={busy || !ready}>{busy ? "Saving…" : "Done"}</button>
      </div>
      <div className="ppc-area">
        <div
          ref={box}
          className="ppc-circle"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onWheel={(e) => setC((v) => fit({ ...v, z: clamp(v.z - e.deltaY * 0.002, 1, 4) }))}
        >
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            style={ready ? { width: W, height: H, transform: `translate(${S / 2 - c.cx * W}px, ${S / 2 - c.cy * H}px)` } : { opacity: 0 }}
          />
        </div>
      </div>
      <p className="ppc-hint">Drag to move · pinch to zoom</p>
    </div>
  );
}
