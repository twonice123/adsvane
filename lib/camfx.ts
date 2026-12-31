// Camera filters for the in-app camera: color looks, face effects and background swaps.
// Everything is drawn on a canvas, so what you see is exactly what gets recorded.
// Face and background tracking use MediaPipe (Apache-2.0), loaded from /mp only when a
// filter needs it. All artwork here is drawn in code (no third-party images).
import type { FaceLandmarker, ImageSegmenter, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { BEAUTY, BeautyPainter } from "./beauty";
import { HIDE_IDS, drawHide } from "./hideface";

export type FxKind = "look" | "face" | "bg" | "beauty";
// Groups shown as chips above the filter cards (and as tabs in Effects).
export type FxGroup = "business" | "beauty" | "color" | "fun" | "hair" | "bg" | "hide";
export type Fx = { id: string; name: string; kind: FxKind; group: FxGroup };

export const GROUPS: { id: FxGroup | "all"; name: string }[] = [
  { id: "all", name: "For you" },
  { id: "beauty", name: "Beauty" },
  { id: "business", name: "Business" },
  { id: "color", name: "Color" },
  { id: "fun", name: "Fun" },
  { id: "hair", name: "Hair color" },
  { id: "bg", name: "Backgrounds" },
  { id: "hide", name: "Hide face" },
];

// Order of the swipe row. Face beauty (smooth skin) comes first, then business looks.
export const FILTERS: Fx[] = [
  { id: "normal", name: "Natural", kind: "look", group: "color" },
  { id: "smooth", name: "Smooth skin", kind: "beauty", group: "beauty" },
  { id: "puppy", name: "Puppy", kind: "face", group: "fun" },
  { id: "flowers", name: "Flower crown", kind: "face", group: "fun" },
  { id: "kitty", name: "Kitty", kind: "face", group: "fun" },
  { id: "butterflies", name: "Butterflies", kind: "face", group: "fun" },
  { id: "sparkle", name: "Sparkle", kind: "face", group: "fun" },
  { id: "freckles", name: "Freckles", kind: "face", group: "fun" },
  { id: "frames", name: "Gold frames", kind: "face", group: "fun" },
  { id: "cartoon", name: "Cartoon eyes", kind: "beauty", group: "fun" },
  { id: "hair-rose", name: "Rose gold hair", kind: "beauty", group: "hair" },
  { id: "hair-honey", name: "Caramel", kind: "beauty", group: "hair" },
  { id: "hair-copper", name: "Copper red", kind: "beauty", group: "hair" },
  { id: "hair-lilac", name: "Violet", kind: "beauty", group: "hair" },
  { id: "lips", name: "Bold lips", kind: "beauty", group: "beauty" },
  { id: "flawless", name: "Flawless", kind: "beauty", group: "beauty" },
  { id: "glam", name: "Glam", kind: "beauty", group: "beauty" },
  { id: "smile", name: "Bright smile", kind: "beauty", group: "beauty" },
  { id: "eyes", name: "Bright eyes", kind: "beauty", group: "beauty" },
  { id: "fresh-face", name: "Fresh face", kind: "beauty", group: "beauty" },
  { id: "darkhair", name: "Dark hair", kind: "beauty", group: "beauty" },
  { id: "salon", name: "Salon light", kind: "look", group: "business" },
  { id: "fresh", name: "Fresh cut", kind: "look", group: "business" },
  { id: "golden", name: "Golden hour", kind: "look", group: "business" },
  { id: "white", name: "Studio white", kind: "look", group: "business" },
  { id: "bw", name: "Clean B&W", kind: "look", group: "color" },
  { id: "split", name: "Before & after", kind: "look", group: "business" },
  { id: "glow", name: "Soft glow", kind: "look", group: "beauty" },
  { id: "rosy", name: "Rosy", kind: "look", group: "beauty" },
  { id: "warm", name: "Warm", kind: "look", group: "color" },
  { id: "cool", name: "Cool", kind: "look", group: "color" },
  { id: "vintage", name: "Vintage", kind: "look", group: "color" },
  { id: "drama", name: "Drama", kind: "look", group: "color" },
  { id: "blush", name: "Blush", kind: "face", group: "beauty" },
  { id: "shades", name: "Sunglasses", kind: "face", group: "fun" },
  { id: "crown", name: "Crown", kind: "face", group: "fun" },
  { id: "hearts", name: "Hearts", kind: "face", group: "fun" },
  { id: "bunny", name: "Bunny ears", kind: "face", group: "fun" },
  { id: "santa", name: "Santa hat", kind: "face", group: "fun" },
  { id: "blur", name: "Blur background", kind: "bg", group: "bg" },
  { id: "studio", name: "Studio", kind: "bg", group: "bg" },
  { id: "sunset", name: "Sunset", kind: "bg", group: "bg" },
  { id: "city", name: "City lights", kind: "bg", group: "bg" },
  { id: "snow", name: "Snow", kind: "bg", group: "bg" },
  { id: "ocean", name: "Ocean", kind: "bg", group: "bg" },
  { id: "neon", name: "Neon", kind: "bg", group: "bg" },
  { id: "bear", name: "Bear mask", kind: "face", group: "hide" },
  { id: "robot", name: "Robot", kind: "face", group: "hide" },
  { id: "pixel", name: "Pixel face", kind: "face", group: "hide" },
  { id: "blurface", name: "Blur face", kind: "face", group: "hide" },
];

// Preview picture for each filter: the filter drawn on one of Goozio's 4 model photos
// (AI-made people, public/cam/model-1..4.jpg), made once with the real renderer and mixed
// so neighbouring cards show different people. Never the member's own face.
export const PREVIEW_MODEL: Record<string, number> = {
  smooth: 1, flawless: 2, glam: 1, smile: 2, eyes: 1, "fresh-face": 2, darkhair: 1,
  normal: 2, salon: 1, fresh: 3, golden: 4, white: 2, bw: 3, split: 1, glow: 2, rosy: 1, warm: 4, cool: 3,
  vintage: 2, drama: 4, blush: 1, shades: 4, crown: 2, hearts: 1, bunny: 3, santa: 2,
  puppy: 3, flowers: 1, kitty: 2, butterflies: 1, sparkle: 1, freckles: 2, frames: 3, cartoon: 4,
  "hair-rose": 1, "hair-honey": 2, "hair-copper": 1, "hair-lilac": 2, lips: 1,
  bear: 2, robot: 3, pixel: 1, blurface: 4,
  blur: 1, studio: 2, sunset: 3, city: 4, snow: 1, ocean: 2, neon: 3,
};
export const fxPreview = (id: string) => `/cam/fx/${id}.jpg?v=3`;

export const fxById = (id: string) => FILTERS.find((f) => f.id === id) || FILTERS[0];

// ---------- tracking engines (lazy) ----------
type Engine = "face" | "seg" | "hair";
type Engines = { face?: FaceLandmarker; seg?: ImageSegmenter; hair?: ImageSegmenter };
const engines: Engines = {};
let loading: Partial<Record<Engine, Promise<void>>> = {};

async function vision() {
  const mp = await import("@mediapipe/tasks-vision");
  const files = await mp.FilesetResolver.forVisionTasks("/mp/wasm");
  return { mp, files };
}

export function loadEngine(which: Engine): Promise<void> {
  if (loading[which]) return loading[which]!;
  const p = (async () => {
    const { mp, files } = await vision();
    const make = async (delegate: "GPU" | "CPU") =>
      which === "face"
        ? (engines.face = await mp.FaceLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: "/mp/face_landmarker.task", delegate },
            runningMode: "VIDEO",
            numFaces: 1,
          }))
        : (engines[which] = await mp.ImageSegmenter.createFromOptions(files, {
            baseOptions: { modelAssetPath: which === "hair" ? "/mp/hair_segmenter.tflite" : "/mp/selfie_segmenter.tflite", delegate },
            runningMode: "VIDEO",
            outputConfidenceMasks: true,
            outputCategoryMask: false,
          }));
    try {
      await make("GPU");
    } catch {
      await make("CPU");
    }
  })();
  loading[which] = p;
  p.catch(() => {
    loading = { ...loading, [which]: undefined };
  });
  return p;
}

// Tracking each filter needs: face points, the person cut-out, and/or the hair mask.
export const needs = (f: Fx): Engine[] =>
  f.kind === "face" ? ["face"] : f.kind === "bg" ? ["seg"] : f.kind === "beauty" ? (beautyOf(f.id).hair || beautyOf(f.id).hairColor ? ["face", "hair"] : ["face"]) : [];
export const engineReady = (f: Fx) => needs(f).every((n) => !!engines[n]);
const beautyOf = (id: string) => BEAUTY[id] || BEAUTY.smooth;

// ---------- renderer ----------
const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

export class FxRenderer {
  out: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  small = mk(180, 320); // what the trackers look at
  tiny = mk(36, 64); // for blur
  soft = mk(180, 320); // for soft glow
  mask = mk(180, 320);
  person: HTMLCanvasElement;
  bgCache = new Map<string, HTMLCanvasElement>();
  beautyP = new BeautyPainter();
  hairMask = mk(180, 320);
  lastTs = 0;
  /** Live: a sideways (landscape) camera picture is shown whole over a soft blurred copy,
   *  instead of being cut down to the middle, which made faces look huge. */
  fit = false;
  constructor(w = 1080, h = 1920) {
    this.out = mk(w, h);
    this.ctx = this.out.getContext("2d")!;
    this.person = mk(w, h);
  }

  // Changes the picture size (a slow phone drops from 1080 to 720 wide).
  resize(w: number, h: number) {
    this.out.width = w;
    this.out.height = h;
    this.person.width = w;
    this.person.height = h;
    this.bgCache.clear();
  }

  // Draws one frame from the camera with the chosen filter.
  draw(v: HTMLVideoElement | HTMLCanvasElement, fx: Fx, mirror: boolean, t: number) {
    const { out, ctx } = this;
    const W = out.width;
    const H = out.height;
    if (!(v instanceof HTMLVideoElement ? v.videoWidth : v.width)) return;
    const vw = v instanceof HTMLVideoElement ? v.videoWidth : v.width;
    const vh = v instanceof HTMLVideoElement ? v.videoHeight : v.height;
    if (this.fit && vw > vh && H > W) {
      drawCover(ctx, v, W, H, mirror, false);
      blurInto(ctx, out, this.tiny, W, H);
      fill(ctx, "source-over", "#000", W, H, 0.25);
      const s = W / vw;
      ctx.save();
      if (mirror) {
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(v, 0, (H - vh * s) / 2, W, vh * s);
      ctx.restore();
    } else drawCover(ctx, v, W, H, mirror, true);

    const ts = Math.max(this.lastTs + 1, Math.round(t));
    this.lastTs = ts;
    if (fx.kind === "bg") this.background(fx.id, ts, t);
    else if (fx.kind === "look") applyLook(ctx, fx.id, W, H, this);
    else if (fx.kind === "face") this.face(fx.id, ts, t);
    else if (fx.kind === "beauty") this.beauty(fx.id, ts);
  }

  private beauty(id: string, ts: number) {
    const f = engines.face;
    if (!f) return;
    this.feedSmall();
    const b = beautyOf(id);
    let lm: NormalizedLandmark[] | undefined;
    try {
      lm = f.detectForVideo(this.small, ts).faceLandmarks[0];
    } catch {
      return;
    }
    let hair: HTMLCanvasElement | null = null;
    if ((b.hair || b.hairColor) && engines.hair) {
      try {
        const r = engines.hair.segmentForVideo(this.small, ts);
        const m = r.confidenceMasks?.[1] || r.confidenceMasks?.[0];
        const data = m?.getAsFloat32Array();
        if (data) {
          const hc = this.hairMask.getContext("2d")!;
          const img = hc.createImageData(this.hairMask.width, this.hairMask.height);
          for (let i = 0; i < data.length; i++) img.data[i * 4 + 3] = Math.min(1, Math.max(0, (data[i] - 0.3) / 0.4)) * 255;
          hc.putImageData(img, 0, 0);
          hair = this.hairMask;
        }
        r.close();
      } catch {
        hair = null;
      }
    }
    if (lm) this.beautyP.paint(this.ctx, b, lm, hair);
  }

  private feedSmall() {
    const s = this.small.getContext("2d")!;
    s.drawImage(this.out, 0, 0, this.small.width, this.small.height);
  }

  private face(id: string, ts: number, t: number) {
    const f = engines.face;
    if (!f) return;
    this.feedSmall();
    let lm: NormalizedLandmark[] | undefined;
    try {
      lm = f.detectForVideo(this.small, ts).faceLandmarks[0];
    } catch {
      return;
    }
    if (lm) drawFace(this.ctx, id, lm, this.out.width, this.out.height, t);
  }

  private background(id: string, ts: number, t: number) {
    const seg = engines.seg;
    if (!seg) return;
    this.feedSmall();
    const { out, ctx, person, mask } = this;
    const W = out.width;
    const H = out.height;
    let data: Float32Array | undefined;
    try {
      const r = seg.segmentForVideo(this.small, ts);
      const m = r.confidenceMasks?.[0];
      data = m?.getAsFloat32Array();
      r.close();
    } catch {
      return;
    }
    if (!data) return;
    // Mask: person = opaque, background = clear (soft edges come from scaling up).
    const mc = mask.getContext("2d")!;
    const img = mc.createImageData(mask.width, mask.height);
    for (let i = 0; i < data.length; i++) {
      const a = Math.min(1, Math.max(0, (data[i] - 0.25) / 0.5));
      img.data[i * 4 + 3] = a * 255;
    }
    mc.putImageData(img, 0, 0);
    const pc = person.getContext("2d")!;
    pc.globalCompositeOperation = "copy";
    pc.drawImage(out, 0, 0);
    pc.globalCompositeOperation = "destination-in";
    pc.imageSmoothingEnabled = true;
    pc.drawImage(mask, 0, 0, W, H);
    pc.globalCompositeOperation = "source-over";
    // New background, then the person on top.
    if (id === "blur") blurInto(ctx, out, this.tiny, W, H);
    else drawBackground(ctx, id, W, H, t, this.bgCache);
    ctx.drawImage(person, 0, 0);
  }
}

// Fills W x H with the video like CSS object-fit: cover.
// With `clear` on, a light clarity touch (a little more contrast and color) like phone camera
// apps add, so the live picture looks crisp instead of flat. Skipped where ctx.filter is missing.
let ctxFilter: boolean | null = null;
const CLEAR = "contrast(1.06) saturate(1.08) brightness(1.02)";
export function drawCover(ctx: CanvasRenderingContext2D, v: HTMLVideoElement | HTMLCanvasElement, W: number, H: number, mirror: boolean, clear = false) {
  if (ctxFilter == null) {
    const t = mk(2, 2).getContext("2d")!;
    t.filter = "contrast(1.1)";
    ctxFilter = t.filter === "contrast(1.1)";
  }
  const vw = v instanceof HTMLVideoElement ? v.videoWidth : v.width;
  const vh = v instanceof HTMLVideoElement ? v.videoHeight : v.height;
  const s = Math.max(W / vw, H / vh);
  const dw = vw * s;
  const dh = vh * s;
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (clear && ctxFilter) ctx.filter = CLEAR;
  if (mirror) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.filter = "none";
  ctx.restore();
}

function blurInto(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, tiny: HTMLCanvasElement, W: number, H: number) {
  const t = tiny.getContext("2d")!;
  t.imageSmoothingEnabled = true;
  t.drawImage(src, 0, 0, tiny.width, tiny.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(tiny, 0, 0, W, H);
  ctx.restore();
}

// Raises contrast by blending the frame onto itself.
function contrast(ctx: CanvasRenderingContext2D, amount: number) {
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = amount;
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.restore();
}

function fill(ctx: CanvasRenderingContext2D, op: GlobalCompositeOperation, color: string, W: number, H: number, alpha = 1) {
  ctx.save();
  ctx.globalCompositeOperation = op;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function applyLook(ctx: CanvasRenderingContext2D, id: string, W: number, H: number, r?: { soft: HTMLCanvasElement }) {
  switch (id) {
    case "salon": // bright, clean light that flatters hair and skin
      fill(ctx, "screen", "#2a2230", W, H, 0.55);
      fill(ctx, "soft-light", "#fff1e6", W, H, 0.4);
      contrast(ctx, 0.25);
      break;
    case "fresh": // crisp and sharp, good for cuts, fades and details
      contrast(ctx, 0.5);
      fill(ctx, "soft-light", "#dfe8ff", W, H, 0.25);
      break;
    case "golden":
      fill(ctx, "soft-light", "#ffb547", W, H, 0.5);
      fill(ctx, "screen", "#3a1f00", W, H, 0.45);
      {
        const g = ctx.createRadialGradient(W * 0.8, H * 0.1, 0, W * 0.8, H * 0.1, H * 0.7);
        g.addColorStop(0, "rgba(255,190,90,.35)");
        g.addColorStop(1, "rgba(255,190,90,0)");
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      break;
    case "white": // bright studio, soft colors
      fill(ctx, "screen", "#3a3a40", W, H, 0.7);
      fill(ctx, "saturation", "#808080", W, H, 0.15);
      break;
    case "split": {
      // Left half as it is (before), right half with Salon light (after).
      const half = Math.round(W / 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(half, 0, W - half, H);
      ctx.clip();
      applyLook(ctx, "salon", W, H, r);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, half, H);
      ctx.clip();
      fill(ctx, "saturation", "#808080", W, H, 0.2);
      fill(ctx, "multiply", "#e8e4ea", W, H, 0.6);
      ctx.restore();
      ctx.fillStyle = "#fff";
      ctx.fillRect(half - Math.max(2, W / 240), 0, Math.max(4, W / 120), H);
      const fs = Math.round(W / 26);
      ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      const tag = (x: number, text: string, grad: boolean) => {
        const tw = ctx.measureText(text).width + fs * 1.4;
        const th = fs * 1.9;
        const y = H * 0.14;
        ctx.beginPath();
        ctx.roundRect(x, y, tw, th, th / 2);
        if (grad) {
          const g = ctx.createLinearGradient(x, 0, x + tw, 0);
          g.addColorStop(0, "#8a5cf6");
          g.addColorStop(1, "#e0469a");
          ctx.fillStyle = g;
        } else ctx.fillStyle = "rgba(30,18,60,.55)";
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(text, x + fs * 0.7, y + th / 2 + 1);
        return tw;
      };
      tag(W * 0.13, "BEFORE", false);
      const aw = ctx.measureText("AFTER").width + fs * 1.4;
      tag(W * 0.87 - aw, "AFTER", true);
      break;
    }
    case "glow": {
      const soft = r?.soft || mk(180, 320);
      soft.getContext("2d")!.drawImage(ctx.canvas, 0, 0, soft.width, soft.height);
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.drawImage(soft, 0, 0, W, H);
      ctx.restore();
      fill(ctx, "screen", "#2a1f2a", W, H, 0.6);
      fill(ctx, "soft-light", "#ffd9e6", W, H, 0.35);
      break;
    }
    case "warm":
      fill(ctx, "soft-light", "#ff9a3c", W, H, 0.45);
      fill(ctx, "screen", "#2b1400", W, H, 0.5);
      break;
    case "cool":
      fill(ctx, "soft-light", "#3c8cff", W, H, 0.45);
      fill(ctx, "screen", "#001a2b", W, H, 0.5);
      break;
    case "rosy":
      fill(ctx, "soft-light", "#ff4fa3", W, H, 0.4);
      fill(ctx, "screen", "#2a0a24", W, H, 0.5);
      break;
    case "vintage":
      fill(ctx, "saturation", "#808080", W, H, 0.45);
      fill(ctx, "soft-light", "#c8964b", W, H, 0.55);
      fill(ctx, "lighten", "#2e2620", W, H, 1);
      break;
    case "drama":
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.55;
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.restore();
      {
        const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,.55)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      break;
    case "bw":
      fill(ctx, "saturation", "#808080", W, H, 1);
      fill(ctx, "soft-light", "#9a9a9a", W, H, 0.5);
      break;
  }
}

// ---------- face effects ----------
type P = { x: number; y: number };
function drawFace(ctx: CanvasRenderingContext2D, id: string, lm: NormalizedLandmark[], W: number, H: number, t: number) {
  if (HIDE_IDS.includes(id)) return drawHide(ctx, id, lm, W, H, t);
  const p = (i: number): P => ({ x: lm[i].x * W, y: lm[i].y * H });
  let a = p(234);
  let b = p(454);
  if (b.x < a.x) [a, b] = [b, a];
  const fw = Math.hypot(b.x - a.x, b.y - a.y);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const mid = p(168);
  const top = p(10);
  ctx.save();
  if (id === "shades") {
    ctx.translate(mid.x, mid.y);
    ctx.rotate(ang);
    const lw = fw * 0.36;
    const lh = fw * 0.24;
    ctx.lineWidth = fw * 0.03;
    ctx.strokeStyle = "#111";
    for (const sx of [-1, 1]) {
      const cx = sx * fw * 0.22;
      const g = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2);
      g.addColorStop(0, "#3a2b52");
      g.addColorStop(1, "#0b0712");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(cx - lw / 2, -lh / 2, lw, lh, [lh * 0.25, lh * 0.25, lh * 0.55, lh * 0.55]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath();
      ctx.ellipse(cx - lw * 0.2, -lh * 0.18, lw * 0.12, lh * 0.08, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-fw * 0.04, -lh * 0.25);
    ctx.quadraticCurveTo(0, -lh * 0.4, fw * 0.04, -lh * 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-fw * 0.4, -lh * 0.35);
    ctx.lineTo(-fw * 0.5, -lh * 0.3);
    ctx.moveTo(fw * 0.4, -lh * 0.35);
    ctx.lineTo(fw * 0.5, -lh * 0.3);
    ctx.stroke();
  } else if (id === "santa") {
    ctx.translate(top.x, top.y);
    ctx.rotate(ang);
    const w = fw * 1.15;
    ctx.fillStyle = "#d6202f";
    ctx.beginPath();
    ctx.moveTo(-w / 2, -fw * 0.05);
    ctx.quadraticCurveTo(-w * 0.35, -fw * 0.75, w * 0.15, -fw * 0.8);
    ctx.quadraticCurveTo(w * 0.55, -fw * 0.75, w * 0.62, -fw * 0.35);
    ctx.quadraticCurveTo(w * 0.4, -fw * 0.55, w * 0.38, -fw * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.12)";
    ctx.beginPath();
    ctx.moveTo(w * 0.1, -fw * 0.78);
    ctx.quadraticCurveTo(w * 0.5, -fw * 0.7, w * 0.6, -fw * 0.38);
    ctx.quadraticCurveTo(w * 0.35, -fw * 0.5, w * 0.3, -fw * 0.1);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(-w * 0.56, -fw * 0.16, w * 1.08, fw * 0.24, fw * 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * 0.62, -fw * 0.33, fw * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "bunny") {
    ctx.translate(top.x, top.y);
    ctx.rotate(ang);
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * fw * 0.2, -fw * 0.05);
      ctx.rotate(sx * (0.22 + Math.sin(t / 400) * 0.04));
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "rgba(0,0,0,.15)";
      ctx.lineWidth = fw * 0.015;
      ctx.beginPath();
      ctx.ellipse(0, -fw * 0.42, fw * 0.13, fw * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffb3cf";
      ctx.beginPath();
      ctx.ellipse(0, -fw * 0.42, fw * 0.065, fw * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // little nose
    const n = p(4);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#ff7aa8";
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, fw * 0.05, fw * 0.035, ang, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "crown") {
    ctx.translate(top.x, top.y);
    ctx.rotate(ang);
    const w = fw * 0.8;
    const h = fw * 0.42;
    const y0 = -fw * 0.08;
    const g = ctx.createLinearGradient(0, y0 - h, 0, y0);
    g.addColorStop(0, "#ffe680");
    g.addColorStop(1, "#d99a1c");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#a8700c";
    ctx.lineWidth = fw * 0.012;
    ctx.beginPath();
    ctx.moveTo(-w / 2, y0);
    ctx.lineTo(-w / 2, y0 - h * 0.6);
    ctx.lineTo(-w / 4, y0 - h * 0.3);
    ctx.lineTo(0, y0 - h);
    ctx.lineTo(w / 4, y0 - h * 0.3);
    ctx.lineTo(w / 2, y0 - h * 0.6);
    ctx.lineTo(w / 2, y0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const gems: [number, number, string][] = [[-w / 2, y0 - h * 0.62, "#e0245e"], [0, y0 - h * 1.02, "#7c5cff"], [w / 2, y0 - h * 0.62, "#e0245e"], [0, y0 - h * 0.25, "#2bb3a3"]];
    for (const [x, y, c] of gems) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, fw * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === "blush") {
    for (const i of [205, 425]) {
      const c = p(i);
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, fw * 0.16);
      g.addColorStop(0, "rgba(255,90,140,.45)");
      g.addColorStop(1, "rgba(255,90,140,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, fw * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.font = `${fw * 0.12}px system-ui`;
    ctx.textAlign = "center";
    const sp = [p(205), p(425)];
    sp.forEach((c, k) => ctx.fillText("✨", c.x + (k ? 1 : -1) * fw * 0.12, c.y - fw * 0.1 + Math.sin(t / 300 + k) * fw * 0.02));
  } else if (id === "hearts") {
    ctx.translate(top.x, top.y);
    ctx.rotate(ang);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let k = 0; k < 5; k++) {
      const a2 = t / 900 + (k * Math.PI * 2) / 5;
      const x = Math.cos(a2) * fw * 0.55;
      const y = -fw * 0.25 + Math.sin(a2) * fw * 0.12;
      const s = fw * (0.14 + 0.05 * Math.sin(a2));
      ctx.globalAlpha = Math.sin(a2) > -0.2 ? 1 : 0.55;
      ctx.font = `${s}px system-ui`;
      ctx.fillText("💗", x, y);
    }
  } else if (id === "puppy") {
    puppy(ctx, p, fw, ang, top, t);
  } else if (id === "kitty") {
    kitty(ctx, p, fw, ang, top);
  } else if (id === "flowers") {
    flowerCrown(ctx, fw, ang, top);
  } else if (id === "butterflies") {
    butterflies(ctx, fw, ang, top, t);
  } else if (id === "sparkle") {
    sparkle(ctx, p, fw, t);
  } else if (id === "freckles") {
    freckles(ctx, p, fw, ang);
  } else if (id === "frames") {
    goldFrames(ctx, p, fw, ang);
  }
  ctx.restore();
}

// ---------- fun lenses (all artwork drawn here in code) ----------
// Static parts are drawn once into a sprite at a reference face width of 400 px and then
// scaled to the face, so shadows and gradients stay cheap on phones.
const REF = 400;
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  let s = sprites.get(key);
  if (!s) {
    s = mk(Math.ceil(w), Math.ceil(h));
    paint(s.getContext("2d")!);
    sprites.set(key, s);
  }
  return s;
}
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mid2 = (a: P, b: P): P => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Floppy ear: narrow where it joins the head, wide and round at the bottom.
function puppyEar() {
  const L = REF * 0.72;
  const w = REF * 0.32;
  return sprite("puppy-ear", w * 1.3, L * 1.12, (c) => {
    c.translate(w * 0.65, L * 0.06);
    const shape = () => {
      c.beginPath();
      c.moveTo(-w * 0.3, 0);
      c.bezierCurveTo(-w * 0.55, L * 0.3, -w * 0.62, L * 0.85, -w * 0.1, L);
      c.quadraticCurveTo(w * 0.25, L * 1.04, w * 0.5, L * 0.82);
      c.bezierCurveTo(w * 0.66, L * 0.5, w * 0.6, L * 0.2, w * 0.3, 0);
      c.quadraticCurveTo(0, -w * 0.16, -w * 0.3, 0);
      c.closePath();
    };
    c.shadowColor = "rgba(40,20,10,.35)";
    c.shadowBlur = REF * 0.03;
    c.shadowOffsetY = REF * 0.01;
    const g = c.createLinearGradient(0, 0, 0, L);
    g.addColorStop(0, "#9a6237");
    g.addColorStop(0.6, "#7a4523");
    g.addColorStop(1, "#5a3017");
    c.fillStyle = g;
    shape();
    c.fill();
    c.shadowColor = "transparent";
    // Soft sheen and fur lines.
    c.save();
    shape();
    c.clip();
    const h = c.createRadialGradient(-w * 0.15, L * 0.35, 0, -w * 0.15, L * 0.35, w * 0.55);
    h.addColorStop(0, "rgba(255,220,180,.35)");
    h.addColorStop(1, "rgba(255,220,180,0)");
    c.fillStyle = h;
    c.fillRect(-w, 0, w * 2, L);
    // Darker inner side and a soft fold, so the ear looks rounded, not flat.
    const side = c.createLinearGradient(-w * 0.6, 0, w * 0.6, 0);
    side.addColorStop(0, "rgba(255,225,190,.18)");
    side.addColorStop(0.55, "rgba(0,0,0,0)");
    side.addColorStop(1, "rgba(35,15,5,.45)");
    c.fillStyle = side;
    c.fillRect(-w, 0, w * 2, L * 1.1);
    c.strokeStyle = "rgba(50,25,10,.25)";
    c.lineWidth = REF * 0.006;
    const r = rng(11);
    c.strokeStyle = "rgba(50,25,10,.18)";
    for (let k = 0; k < 18; k++) {
      const x = (r() - 0.5) * w * 1.1;
      const y = L * (0.2 + r() * 0.75);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + REF * 0.01, y + REF * 0.03, x - REF * 0.004, y + REF * 0.06);
      c.stroke();
    }
    c.restore();
  });
}

function puppy(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, ang: number, top: P, t: number) {
  const k = fw / REF;
  const ear = puppyEar();
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(top.x, top.y);
    ctx.rotate(ang);
    ctx.translate(sx * fw * 0.4, -fw * 0.24);
    ctx.rotate(-sx * (0.5 + Math.sin(t / 380 + sx) * 0.03));
    ctx.scale(k * (sx < 0 ? 1 : -1), k);
    ctx.drawImage(ear, -ear.width / 2, 0);
    ctx.restore();
  }
  // Tongue when the mouth opens.
  const up = p(13);
  const lo = p(14);
  const open = Math.hypot(up.x - lo.x, up.y - lo.y);
  if (open > fw * 0.08) {
    const m = mid2(up, lo);
    const len = Math.min(fw * 0.42, fw * 0.16 + open * 1.4);
    const tw = fw * 0.17;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, "#e2557a");
    g.addColorStop(1, "#ff9db3");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-tw / 2, 0);
    ctx.lineTo(-tw / 2, len - tw / 2);
    ctx.arc(0, len - tw / 2, tw / 2, Math.PI, 0, true);
    ctx.lineTo(tw / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(160,30,70,.45)";
    ctx.lineWidth = fw * 0.01;
    ctx.beginPath();
    ctx.moveTo(0, tw * 0.2);
    ctx.lineTo(0, len - tw * 0.6);
    ctx.stroke();
    ctx.restore();
  }
  // Nose.
  const n = p(4);
  ctx.save();
  ctx.translate(n.x, n.y - fw * 0.02);
  ctx.rotate(ang);
  const nw = fw * 0.2;
  const nh = fw * 0.13;
  const g = ctx.createRadialGradient(-nw * 0.1, -nh * 0.3, 0, 0, 0, nw * 0.7);
  g.addColorStop(0, "#4a3833");
  g.addColorStop(1, "#140d0c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-nw / 2, -nh * 0.35);
  ctx.bezierCurveTo(-nw / 2, -nh * 0.75, nw / 2, -nh * 0.75, nw / 2, -nh * 0.35);
  ctx.bezierCurveTo(nw / 2, nh * 0.15, nw * 0.12, nh * 0.5, 0, nh * 0.5);
  ctx.bezierCurveTo(-nw * 0.12, nh * 0.5, -nw / 2, nh * 0.15, -nw / 2, -nh * 0.35);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.beginPath();
  ctx.ellipse(-nw * 0.16, -nh * 0.38, nw * 0.12, nh * 0.1, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function kittyEar() {
  const w = REF * 0.34;
  const h = REF * 0.4;
  return sprite("kitty-ear", w * 1.3, h * 1.25, (c) => {
    c.translate(w * 0.65, h * 1.1);
    const tri = (s: number) => {
      c.beginPath();
      c.moveTo(-w * 0.5 * s, 0);
      c.quadraticCurveTo(-w * 0.32 * s, -h * 0.55 * s, -w * 0.04 * s, -h * s);
      c.quadraticCurveTo(w * 0.06 * s, -h * 1.03 * s, w * 0.12 * s, -h * 0.94 * s);
      c.quadraticCurveTo(w * 0.42 * s, -h * 0.5 * s, w * 0.5 * s, 0);
      c.closePath();
    };
    c.shadowColor = "rgba(30,20,40,.3)";
    c.shadowBlur = REF * 0.03;
    const g = c.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, "#6e6670");
    g.addColorStop(1, "#3d3742");
    c.fillStyle = g;
    tri(1);
    c.fill();
    c.shadowColor = "transparent";
    const pg = c.createLinearGradient(0, -h * 0.8, 0, 0);
    pg.addColorStop(0, "#ffc2d4");
    pg.addColorStop(1, "#f58fae");
    c.fillStyle = pg;
    c.save();
    c.translate(0, -h * 0.04);
    tri(0.66);
    c.fill();
    c.restore();
  });
}

function kitty(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, ang: number, top: P) {
  const k = fw / REF;
  const ear = kittyEar();
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(top.x, top.y);
    ctx.rotate(ang);
    ctx.translate(sx * fw * 0.3, -fw * 0.12);
    ctx.rotate(sx * 0.3);
    ctx.scale(k * sx * 0.8, k * 0.8);
    ctx.drawImage(ear, -ear.width / 2, -ear.height * (1.1 / 1.25));
    ctx.restore();
  }
  // Whiskers from the sides of the nose.
  ctx.save();
  ctx.lineCap = "round";
  for (const [i, sx] of [[98, -1], [327, 1]] as const) {
    let o = p(i);
    // On a mirrored picture the left/right points swap; push outward from the nose either way.
    const n = p(4);
    const side = Math.sign(o.x - n.x) || sx;
    o = { x: o.x + side * fw * 0.06, y: o.y + fw * 0.01 };
    for (const a of [-0.16, 0.02, 0.2]) {
      const dir = ang + (side > 0 ? a : Math.PI - a);
      const ex = o.x + Math.cos(dir) * fw * 0.3;
      const ey = o.y + Math.sin(dir) * fw * 0.3;
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = fw * 0.016;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.quadraticCurveTo((o.x + ex) / 2, (o.y + ey) / 2 - fw * 0.02, ex, ey);
      ctx.stroke();
      ctx.strokeStyle = "rgba(35,28,40,.9)";
      ctx.lineWidth = fw * 0.008;
      ctx.stroke();
    }
  }
  // Little pink nose.
  const n = p(4);
  ctx.translate(n.x, n.y - fw * 0.01);
  ctx.rotate(ang);
  const nw = fw * 0.1;
  ctx.fillStyle = "#f27fa3";
  ctx.beginPath();
  ctx.moveTo(-nw / 2, -nw * 0.3);
  ctx.quadraticCurveTo(0, -nw * 0.5, nw / 2, -nw * 0.3);
  ctx.quadraticCurveTo(nw * 0.1, nw * 0.4, 0, nw * 0.42);
  ctx.quadraticCurveTo(-nw * 0.1, nw * 0.4, -nw / 2, -nw * 0.3);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.beginPath();
  ctx.ellipse(-nw * 0.12, -nw * 0.2, nw * 0.1, nw * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlower(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  for (let i = 0; i < 5; i++) {
    c.save();
    c.rotate((i * Math.PI * 2) / 5);
    const g = c.createRadialGradient(0, -r * 0.2, 0, 0, -r * 0.55, r * 0.6);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, color);
    g.addColorStop(1, color);
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, -r * 0.55, r * 0.38, r * 0.55, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(120,40,80,.15)";
    c.lineWidth = r * 0.04;
    c.stroke();
    c.restore();
  }
  const cg = c.createRadialGradient(-r * 0.05, -r * 0.05, 0, 0, 0, r * 0.24);
  cg.addColorStop(0, "#fff3b0");
  cg.addColorStop(1, "#e8a52a");
  c.fillStyle = cg;
  c.beginPath();
  c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function crownSprite() {
  const W = REF * 1.4;
  const H = REF * 0.62;
  return sprite("flowers", W, H, (c) => {
    c.translate(W / 2, H * 0.55);
    const at = (u: number): P => ({ x: u * REF * 0.55, y: -REF * 0.02 + u * u * REF * 0.2 });
    // Leaves first.
    c.shadowColor = "rgba(20,40,20,.3)";
    c.shadowBlur = REF * 0.02;
    for (let i = 0; i < 12; i++) {
      const u = -1.02 + (i * 2.04) / 11;
      const q = at(u);
      const tang = Math.atan2(2 * u * REF * 0.2, REF * 0.55);
      c.save();
      c.translate(q.x, q.y);
      c.rotate(tang + (i % 2 ? -0.9 : 0.9));
      const g = c.createLinearGradient(0, 0, REF * 0.11, 0);
      g.addColorStop(0, "#4f8a4a");
      g.addColorStop(1, "#8cc47a");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(REF * 0.06, 0, REF * 0.065, REF * 0.026, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.shadowColor = "rgba(90,30,60,.3)";
    c.shadowBlur = REF * 0.025;
    c.shadowOffsetY = REF * 0.008;
    const cols = ["#ff9fbd", "#fff1ec", "#ffc58f", "#cdb2ff", "#ff7fa6", "#fff1ec", "#ffc58f", "#ff9fbd", "#cdb2ff"];
    const n = cols.length;
    for (let i = 0; i < n; i++) {
      const u = -1 + (i * 2) / (n - 1);
      const q = at(u);
      const big = i % 2 === 0;
      drawFlower(c, q.x, q.y - (big ? REF * 0.01 : 0), REF * (big ? 0.1 - Math.abs(u) * 0.02 : 0.068), cols[i], i * 0.7);
    }
    // Tiny buds between flowers.
    c.shadowColor = "transparent";
    for (let i = 0; i < n - 1; i++) {
      const q = at(-1 + (i * 2 + 1) / (n - 1));
      c.fillStyle = i % 2 ? "#fff6f8" : "#ffd6e2";
      c.beginPath();
      c.arc(q.x, q.y - REF * 0.07, REF * 0.018, 0, Math.PI * 2);
      c.fill();
    }
  });
}

function flowerCrown(ctx: CanvasRenderingContext2D, fw: number, ang: number, top: P) {
  const s = crownSprite();
  ctx.translate(top.x, top.y);
  ctx.rotate(ang);
  ctx.scale((fw / REF) * 1.3, (fw / REF) * 1.3);
  ctx.drawImage(s, -s.width / 2, -s.height * 0.55 - REF * 0.13);
}

function wingSprite(k: number) {
  const pal = [
    ["#b58cff", "#ff7fb6"],
    ["#5ec8ff", "#7c6cff"],
    ["#ffcf6b", "#ff8a5c"],
  ][k % 3];
  const S = REF * 0.3;
  return sprite("wing" + (k % 3), S * 2, S * 2, (c) => {
    c.translate(S, S);
    for (const sx of [-1, 1]) {
      c.save();
      c.scale(sx, 1);
      const g = c.createLinearGradient(0, -S, S, S * 0.6);
      g.addColorStop(0, pal[0]);
      g.addColorStop(1, pal[1]);
      c.fillStyle = g;
      c.strokeStyle = "rgba(40,20,60,.75)";
      c.lineWidth = S * 0.04;
      c.beginPath();
      c.moveTo(0, -S * 0.05);
      c.bezierCurveTo(S * 0.35, -S * 0.95, S * 0.98, -S * 0.75, S * 0.82, -S * 0.15);
      c.bezierCurveTo(S * 0.72, S * 0.05, S * 0.3, S * 0.05, 0, 0);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, S * 0.02);
      c.bezierCurveTo(S * 0.5, S * 0.05, S * 0.7, S * 0.45, S * 0.45, S * 0.62);
      c.bezierCurveTo(S * 0.25, S * 0.75, S * 0.08, S * 0.4, 0, S * 0.08);
      c.fill();
      c.stroke();
      c.fillStyle = "rgba(255,255,255,.85)";
      for (const [x, y, r] of [[0.62, -0.5, 0.07], [0.45, -0.62, 0.045], [0.4, 0.42, 0.05]]) {
        c.beginPath();
        c.arc(S * x, S * y, S * r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    c.fillStyle = "#2a1838";
    c.beginPath();
    c.ellipse(0, S * 0.05, S * 0.05, S * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#2a1838";
    c.lineWidth = S * 0.025;
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, -S * 0.3);
      c.quadraticCurveTo(sx * S * 0.08, -S * 0.55, sx * S * 0.2, -S * 0.62);
      c.stroke();
    }
  });
}

function butterflies(ctx: CanvasRenderingContext2D, fw: number, ang: number, top: P, t: number) {
  ctx.translate(top.x, top.y);
  ctx.rotate(ang);
  const spots: [number, number, number][] = [[-0.62, -0.18, 1], [0.6, -0.32, 0.85], [0.15, -0.58, 0.7], [-0.28, -0.52, 0.6]];
  spots.forEach(([x0, y0, sc], k) => {
    const s = wingSprite(k);
    const x = (x0 + Math.sin(t / 1300 + k * 1.9) * 0.06) * fw;
    const y = (y0 + Math.cos(t / 1100 + k * 2.3) * 0.05) * fw;
    const flap = 0.3 + 0.7 * Math.abs(Math.sin(t / 140 + k * 1.3));
    const z = (fw / REF) * sc;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((k % 2 ? 0.35 : -0.35) + Math.sin(t / 700 + k) * 0.1);
    ctx.scale(z * flap, z);
    ctx.drawImage(s, -s.width / 2, -s.height / 2);
    ctx.restore();
  });
}

function starSprite() {
  const S = REF * 0.16;
  return sprite("star", S * 2, S * 2, (c) => {
    c.translate(S, S);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, S);
    g.addColorStop(0, "rgba(255,245,210,.9)");
    g.addColorStop(0.25, "rgba(255,220,150,.35)");
    g.addColorStop(1, "rgba(255,220,150,0)");
    c.fillStyle = g;
    c.fillRect(-S, -S, S * 2, S * 2);
    c.fillStyle = "#fffdf4";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? S * 0.12 : S * 0.85;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  });
}

function sparkle(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, t: number) {
  const s = starSprite();
  // A soft glow on the cheekbones.
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const i of [117, 346]) {
    const c = p(i);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, fw * 0.12);
    g.addColorStop(0, "rgba(255,230,200,.35)");
    g.addColorStop(1, "rgba(255,230,200,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, fw * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Twinkling stars around the face and on the cheekbones.
  const at = [10, 109, 338, 54, 284, 127, 356, 117, 346, 132, 361, 152, 21, 251];
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  at.forEach((i, k) => {
    const c = p(i);
    const off = k < 7 || k > 11 ? 0.08 : 0;
    const n = p(168);
    const dx = c.x - n.x;
    const dy = c.y - n.y;
    const d = Math.hypot(dx, dy) || 1;
    const x = c.x + (dx / d) * fw * off;
    const y = c.y + (dy / d) * fw * off;
    const tw = Math.max(0, Math.sin(t / 260 + k * 1.7));
    if (tw < 0.05) return;
    const z = (fw / REF) * (0.35 + 0.65 * tw) * (k === 7 || k === 8 ? 0.6 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t / 2000 + k);
    ctx.scale(z, z);
    ctx.drawImage(s, -s.width / 2, -s.height / 2);
    ctx.restore();
  });
  ctx.restore();
}

function freckles(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, ang: number) {
  const c0 = p(195);
  ctx.save();
  // Sun-kissed warmth across the nose and cheeks.
  ctx.globalCompositeOperation = "soft-light";
  for (const i of [205, 425, 195]) {
    const c = p(i);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, fw * 0.16);
    g.addColorStop(0, "rgba(230,110,80,.45)");
    g.addColorStop(1, "rgba(230,110,80,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, fw * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "multiply";
  ctx.translate(c0.x, c0.y);
  ctx.rotate(ang);
  const r = rng(29);
  for (let k = 0; k < 90; k++) {
    // More freckles on the nose bridge and upper cheeks, fewer toward the sides.
    const u = (r() + r() - 1) * 0.34;
    const v = (r() - 0.5) * 0.1 - Math.abs(u) * 0.08;
    if (Math.abs(u) < 0.045 && v > 0.03) continue;
    const rad = fw * (0.0035 + r() * 0.0055);
    ctx.fillStyle = `rgba(${130 + Math.round(r() * 30)},${70 + Math.round(r() * 20)},45,${0.35 + r() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(u * fw, v * fw, rad, rad * 0.85, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function goldFrames(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, ang: number) {
  let L = mid2(p(33), p(133));
  let R = mid2(p(362), p(263));
  if (R.x < L.x) [L, R] = [R, L];
  const d = Math.hypot(R.x - L.x, R.y - L.y);
  const r = d * 0.43;
  const gold = (x0: number, y0: number, x1: number, y1: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "#fff0b8");
    g.addColorStop(0.45, "#d9a441");
    g.addColorStop(1, "#8a5a17");
    return g;
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = fw * 0.02;
  ctx.shadowOffsetY = fw * 0.006;
  for (const c of [L, R]) {
    // Clear lens with a light tint and a reflection.
    ctx.fillStyle = "rgba(255,240,220,.07)";
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = gold(c.x - r, c.y - r, c.x + r, c.y + r);
    ctx.lineWidth = fw * 0.018;
    ctx.stroke();
  }
  ctx.shadowColor = "transparent";
  for (const c of [L, R]) {
    ctx.strokeStyle = "rgba(255,255,255,.45)";
    ctx.lineWidth = fw * 0.012;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * 0.72, ang + Math.PI * 1.08, ang + Math.PI * 1.38);
    ctx.stroke();
  }
  // Bridge and arms.
  ctx.strokeStyle = gold(L.x, L.y - r, R.x, R.y);
  ctx.lineWidth = fw * 0.016;
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const a = { x: L.x + ux * r, y: L.y + uy * r };
  const b = { x: R.x - ux * r, y: R.y - uy * r };
  const m = mid2(a, b);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(m.x + uy * r * 0.35, m.y - ux * r * 0.35, b.x, b.y);
  ctx.stroke();
  let el = p(234);
  let er = p(454);
  if (er.x < el.x) [el, er] = [er, el];
  ctx.beginPath();
  ctx.moveTo(L.x - ux * r, L.y - uy * r);
  ctx.lineTo(el.x + (L.x - el.x) * 0.1, L.y - uy * r + (el.y - L.y) * 0.05);
  ctx.moveTo(R.x + ux * r, R.y + uy * r);
  ctx.lineTo(er.x + (R.x - er.x) * 0.1, R.y + uy * r + (er.y - R.y) * 0.05);
  ctx.stroke();
  ctx.restore();
}

// ---------- backgrounds (drawn in code) ----------
function drawBackground(ctx: CanvasRenderingContext2D, id: string, W: number, H: number, t: number, cache: Map<string, HTMLCanvasElement>) {
  let still = cache.get(id + W);
  if (!still) {
    still = mk(W, H);
    paintBackground(still.getContext("2d")!, id, W, H);
    cache.set(id + W, still);
  }
  ctx.drawImage(still, 0, 0);
  if (id === "snow") {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let k = 0; k < 70; k++) {
      const sp = 0.03 + (k % 7) * 0.01;
      const x = ((k * 97.3) % W) + Math.sin(t / 900 + k) * 12;
      const y = ((k * 53.7 + t * sp) % (H + 20)) - 10;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (k % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (id === "neon") {
    ctx.save();
    ctx.strokeStyle = "rgba(255,79,163,.8)";
    ctx.lineWidth = 3;
    const off = (t / 25) % 60;
    for (let y = H * 0.62 + off; y < H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function paintBackground(ctx: CanvasRenderingContext2D, id: string, W: number, H: number) {
  const lin = (stops: [number, string][], x0 = 0, y0 = 0, x1 = 0, y1 = H) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  };
  const rnd = (() => {
    let s = 7;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  })();
  if (id === "studio") {
    ctx.fillStyle = lin([[0, "#6d4bd8"], [0.55, "#b65bc4"], [1, "#f6a6c8"]]);
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, W * 0.9);
    g.addColorStop(0, "rgba(255,255,255,.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (id === "sunset") {
    ctx.fillStyle = lin([[0, "#2b1b5a"], [0.35, "#c2408a"], [0.6, "#ff8a4c"], [0.72, "#ffd27a"], [0.72, "#4a2a5a"], [1, "#1c1230"]]);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,226,150,.95)";
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.68, W * 0.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "rgba(255,200,120,.35)";
    for (let k = 0; k < 8; k++) ctx.fillRect(W * (0.3 + rnd() * 0.1), H * (0.74 + k * 0.03), W * (0.4 - k * 0.04), 4);
  } else if (id === "city") {
    ctx.fillStyle = lin([[0, "#0b0a24"], [1, "#2a1446"]]);
    ctx.fillRect(0, 0, W, H);
    const cols = ["255,200,90", "255,90,160", "120,160,255", "255,255,255"];
    for (let k = 0; k < 55; k++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const r = 12 + rnd() * 50;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = cols[k % cols.length];
      g.addColorStop(0, `rgba(${c},.55)`);
      g.addColorStop(0.7, `rgba(${c},.25)`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === "snow") {
    ctx.fillStyle = lin([[0, "#1d3360"], [0.7, "#5b7fb8"], [0.7, "#dfe9f7"], [1, "#ffffff"]]);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#183a2c";
    for (let k = 0; k < 6; k++) {
      const x = W * (k / 5);
      const h = H * (0.18 + rnd() * 0.12);
      const b = H * 0.72;
      ctx.beginPath();
      ctx.moveTo(x, b - h);
      ctx.lineTo(x - h * 0.32, b);
      ctx.lineTo(x + h * 0.32, b);
      ctx.fill();
    }
  } else if (id === "ocean") {
    ctx.fillStyle = lin([[0, "#7fd3ff"], [0.5, "#c9efff"], [0.5, "#1e8fc4"], [0.8, "#36c1d6"], [0.8, "#f3dba8"], [1, "#e8c98a"]]);
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,.5)";
    ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      const y = H * (0.54 + k * 0.045);
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x / 40 + k) * 5);
      ctx.stroke();
    }
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath();
    ctx.arc(W * 0.78, H * 0.14, W * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "neon") {
    ctx.fillStyle = lin([[0, "#07021a"], [0.6, "#2a0a4a"], [1, "#12002a"]]);
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(124,92,255,.8)";
    ctx.lineWidth = 3;
    for (let k = -8; k <= 8; k++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + k * 20, H * 0.62);
      ctx.lineTo(W / 2 + k * W * 0.18, H);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, W * 0.4);
    g.addColorStop(0, "rgba(255,79,163,.9)");
    g.addColorStop(1, "rgba(255,79,163,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}
