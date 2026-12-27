// Face beauty for the in-app camera: smooth skin, whiter teeth, brighter and bigger eyes,
// soft lip color, blush and darker hair. All drawn with canvas in our own code, guided by
// MediaPipe face points (and the hair mask for Dark hair). Skin tone is kept natural.
import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

export type Beauty = {
  smooth: number; // 0..1 how smooth the skin gets
  tone?: number; // 0..1 even, soft glow on the skin (does not lighten the skin color)
  teeth?: number; // 0..1 whiter teeth
  eyes?: number; // 0..1 brighter eyes
  bigEyes?: number; // 0..1 slightly bigger eyes
  lips?: number; // 0..1 soft rose lip color
  blush?: number; // 0..1 soft cheek color
  hair?: number; // 0..1 darker, richer hair
  hairColor?: string; // new hair color (keeps the hair's own light and shine)
  lipColor?: string; // lip color for "lips" (default soft rose)
};

export const BEAUTY: Record<string, Beauty> = {
  smooth: { smooth: 0.8 },
  flawless: { smooth: 1, tone: 0.6 },
  smile: { smooth: 0.7, teeth: 1 },
  eyes: { smooth: 0.7, eyes: 1, bigEyes: 0.8 },
  glam: { smooth: 0.9, tone: 0.4, teeth: 0.9, eyes: 0.8, bigEyes: 0.6, lips: 0.65, blush: 0.4 },
  "fresh-face": { smooth: 0.55, teeth: 0.6, eyes: 0.5 },
  darkhair: { smooth: 0.7, hair: 1 },
  cartoon: { smooth: 0.6, eyes: 0.8, bigEyes: 3.5 },
  "hair-rose": { smooth: 0.5, hairColor: "#e0a39a" },
  "hair-honey": { smooth: 0.5, hairColor: "#d29a62" },
  "hair-copper": { smooth: 0.5, hairColor: "#c4532a" },
  "hair-lilac": { smooth: 0.5, hairColor: "#b9a0e0" },
  lips: { smooth: 0.6, lips: 1, lipColor: "#c8102e" },
};

// Face mesh point lists (MediaPipe Face Mesh numbering).
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const EYE_L = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
const EYE_R = [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382];
const BROW_L = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
const BROW_R = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
const LIPS_OUT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const LIPS_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
const NOSTRILS = [[48, 64, 98, 97, 2, 326, 327, 294, 278, 344, 440, 275, 4, 45, 220, 115]];

type P = { x: number; y: number };
const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
};
const size = (c: HTMLCanvasElement, w: number, h: number) => {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
};

// Some phone browsers (older Safari) ignore ctx.filter; then we blur by scaling down and up.
let filterOk: boolean | null = null;
function canFilter() {
  if (filterOk == null) {
    const c = mk(4, 4).getContext("2d")!;
    c.filter = "blur(2px)";
    filterOk = c.filter === "blur(2px)";
  }
  return filterOk;
}

// Canvases we read pixels from every frame.
const rd = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

export class BeautyPainter {
  private crop = mk(2, 2);
  private blur = mk(2, 2);
  private blur2 = mk(2, 2);
  private mask = mk(2, 2);
  private mask2 = mk(2, 2);
  private eye = mk(2, 2);
  private hairC = mk(2, 2);

  // Paints the chosen beauty look on ctx using the face points (0..1 coordinates).
  paint(ctx: CanvasRenderingContext2D, b: Beauty, lm: NormalizedLandmark[], hairMask?: HTMLCanvasElement | null) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const p = (i: number): P => ({ x: lm[i].x * W, y: lm[i].y * H });
    const fw = Math.hypot(p(454).x - p(234).x, p(454).y - p(234).y);
    if (fw < 20) return;
    if (b.hair && hairMask) this.darkHair(ctx, hairMask, b.hair);
    if (b.hairColor && hairMask) this.tintHair(ctx, hairMask, b.hairColor);
    if (b.bigEyes) for (const e of [EYE_L, EYE_R]) this.enlarge(ctx, e.map(p), fw, b.bigEyes);
    if (b.smooth) this.smoothSkin(ctx, p, fw, b.smooth, b.tone || 0);
    if (b.eyes) for (const e of [EYE_L, EYE_R]) this.brightEye(ctx, e.map(p), b.eyes);
    if (b.teeth) this.whiten(ctx, p, fw, b.teeth);
    if (b.lips) this.lipColor(ctx, p, b.lips, b.lipColor);
    if (b.blush) this.blushCheeks(ctx, p, fw, b.blush);
  }

  // Blurs the skin only (not eyes, brows, lips or nostrils) and blends it back.
  private smoothSkin(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, amount: number, tone: number) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const pts = OVAL.map(p);
    let x0 = Math.min(...pts.map((q) => q.x));
    let x1 = Math.max(...pts.map((q) => q.x));
    let y0 = Math.min(...pts.map((q) => q.y));
    let y1 = Math.max(...pts.map((q) => q.y));
    const pad = fw * 0.08;
    x0 = Math.max(0, Math.floor(x0 - pad));
    y0 = Math.max(0, Math.floor(y0 - pad));
    x1 = Math.min(W, Math.ceil(x1 + pad));
    y1 = Math.min(H, Math.ceil(y1 + pad));
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 8 || bh < 8) return;

    // Work at about 320 px across the face: fast on phones, and soft is what we want anyway.
    const s = Math.min(1, 320 / bw);
    const cw = Math.round(bw * s);
    const ch = Math.round(bh * s);
    size(this.crop, cw, ch);
    size(this.blur, cw, ch);
    const cc = rd(this.crop);
    cc.globalCompositeOperation = "copy";
    cc.drawImage(ctx.canvas, x0, y0, bw, bh, 0, 0, cw, ch);

    const r = Math.max(2, cw * 0.028);
    const bc = rd(this.blur);
    bc.globalCompositeOperation = "copy";
    if (canFilter()) {
      bc.filter = `blur(${r.toFixed(1)}px)`;
      bc.drawImage(this.crop, 0, 0);
      bc.filter = "none";
    } else {
      const k = Math.max(4, Math.round(r * 2.2));
      size(this.blur2, Math.ceil(cw / k), Math.ceil(ch / k));
      const tc = this.blur2.getContext("2d")!;
      tc.imageSmoothingQuality = "high";
      tc.drawImage(this.crop, 0, 0, this.blur2.width, this.blur2.height);
      bc.imageSmoothingQuality = "high";
      bc.drawImage(this.blur2, 0, 0, cw, ch);
    }
    // Skin only: face shape minus eyes, brows, lips and nostrils, with soft edges.
    const ms = 0.35;
    size(this.mask, cw * ms, ch * ms);
    const mc = this.mask.getContext("2d")!;
    const tx = (q: P): P => ({ x: (q.x - x0) * s * ms, y: (q.y - y0) * s * ms });
    mc.globalCompositeOperation = "source-over";
    mc.clearRect(0, 0, this.mask.width, this.mask.height);
    mc.fillStyle = "#fff";
    poly(mc, shrink(pts, 0.94).map(tx));
    mc.fill();
    mc.globalCompositeOperation = "destination-out";
    for (const e of [EYE_L, EYE_R]) {
      poly(mc, grow(e.map(p), 1.5).map(tx));
      mc.fill();
    }
    for (const e of [BROW_L, BROW_R]) {
      poly(mc, grow(e.map(p), 1.25).map(tx));
      mc.fill();
    }
    poly(mc, grow(LIPS_OUT.map(p), 1.1).map(tx));
    mc.fill();
    for (const n of NOSTRILS) {
      poly(mc, grow(n.map(p), 0.9).map(tx));
      mc.fill();
    }
    mc.globalCompositeOperation = "source-over";
    if (canFilter()) {
      // Feather the mask edges.
      size(this.blur2, this.mask.width, this.mask.height);
      const fc = this.blur2.getContext("2d")!;
      fc.globalCompositeOperation = "copy";
      fc.filter = `blur(${Math.max(1, this.mask.width * 0.025).toFixed(1)}px)`;
      fc.drawImage(this.mask, 0, 0);
      fc.filter = "none";
      mc.globalCompositeOperation = "copy";
      mc.drawImage(this.blur2, 0, 0);
      mc.globalCompositeOperation = "source-over";
    }
    // Edge-aware blend: smooth where the skin is even (pores, spots, small lines) and keep
    // real edges sharp (nose, jaw, beard). Darker spots are smoothed more than lighter ones.
    size(this.mask2, cw, ch);
    const fc = rd(this.mask2);
    fc.globalCompositeOperation = "copy";
    fc.imageSmoothingQuality = "high";
    fc.drawImage(this.mask, 0, 0, cw, ch);
    const o = cc.getImageData(0, 0, cw, ch).data;
    const m = fc.getImageData(0, 0, cw, ch).data;
    const out = bc.getImageData(0, 0, cw, ch);
    const bl = out.data;
    const t0 = 6;
    const t1 = 22 + 34 * amount;
    const strength = Math.min(1, 0.55 + 0.45 * amount);
    for (let i = 0; i < bl.length; i += 4) {
      const ma = m[i + 3];
      if (!ma) {
        bl[i + 3] = 0;
        continue;
      }
      const dr = bl[i] - o[i];
      const dg = bl[i + 1] - o[i + 1];
      const db = bl[i + 2] - o[i + 2];
      let d = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db));
      if (dr + dg + db > 0) d *= 0.55; // a dark spot on lighter skin
      const w = d <= t0 ? 1 : d >= t1 ? 0 : 1 - (d - t0) / (t1 - t0);
      bl[i + 3] = ma * w * w * strength;
    }
    bc.putImageData(out, 0, 0);

    ctx.save();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.blur, x0, y0, bw, bh);
    if (tone > 0) {
      // A soft glow on the skin: makes it look even and fresh without changing its color.
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = 0.5 * tone;
      ctx.drawImage(this.blur, x0, y0, bw, bh);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.12 * tone;
      ctx.drawImage(this.blur, x0, y0, bw, bh);
    }
    ctx.restore();
  }

  // Whiter teeth: takes the yellow out and brightens only light parts inside the open mouth.
  private whiten(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, amount: number) {
    const open = Math.hypot(p(13).x - p(14).x, p(13).y - p(14).y);
    if (open < fw * 0.02) return;
    ctx.save();
    poly(ctx, LIPS_IN.map(p));
    ctx.clip();
    fillAll(ctx, "saturation", "#808080", 0.7 * amount);
    for (let k = 0; k < 2; k++) {
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.45 * amount;
      ctx.drawImage(ctx.canvas, 0, 0);
    }
    fillAll(ctx, "soft-light", "#eef4ff", 0.5 * amount);
    ctx.restore();
  }

  // Brighter, clearer eyes.
  private brightEye(ctx: CanvasRenderingContext2D, e: P[], amount: number) {
    ctx.save();
    poly(ctx, e);
    ctx.clip();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.6 * amount;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.25 * amount;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.restore();
  }

  // Bigger eyes: a smooth bulge around each eye (no seams), strongest in the middle and
  // fading to nothing at the edge, so brows and cheeks just move gently with it.
  private enlarge(ctx: CanvasRenderingContext2D, e: P[], fw: number, amount: number) {
    const cx = e.reduce((a, q) => a + q.x, 0) / e.length;
    const cy = e.reduce((a, q) => a + q.y, 0) / e.length;
    const R = fw * (amount > 1 ? 0.24 : 0.17);
    const s = Math.min(0.55, 0.12 * amount);
    const x0 = Math.max(0, Math.floor(cx - R));
    const y0 = Math.max(0, Math.floor(cy - R));
    const x1 = Math.min(ctx.canvas.width, Math.ceil(cx + R));
    const y1 = Math.min(ctx.canvas.height, Math.ceil(cy + R));
    const w = x1 - x0;
    const h = y1 - y0;
    if (w < 4 || h < 4) return;
    const src = ctx.getImageData(x0, y0, w, h);
    const out = ctx.createImageData(w, h);
    const a = src.data;
    const o = out.data;
    const ox = cx - x0;
    const oy = cy - y0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const dx = x - ox;
        const dy = y - oy;
        const d = Math.sqrt(dx * dx + dy * dy) / R;
        if (d >= 1) {
          o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = a[i + 2]; o[i + 3] = 255;
          continue;
        }
        const k = 1 - s * (1 - d * d);
        const sx = Math.min(w - 1.001, Math.max(0, ox + dx * k));
        const sy = Math.min(h - 1.001, Math.max(0, oy + dy * k));
        const xi = sx | 0;
        const yi = sy | 0;
        const fx = sx - xi;
        const fy = sy - yi;
        const j = (yi * w + xi) * 4;
        const j2 = j + w * 4;
        for (let c = 0; c < 3; c++) {
          const top = a[j + c] + (a[j + 4 + c] - a[j + c]) * fx;
          const bot = a[j2 + c] + (a[j2 + 4 + c] - a[j2 + c]) * fx;
          o[i + c] = top + (bot - top) * fy;
        }
        o[i + 3] = 255;
      }
    }
    ctx.putImageData(out, x0, y0);
  }

  private lipColor(ctx: CanvasRenderingContext2D, p: (i: number) => P, amount: number, color?: string) {
    ctx.save();
    ctx.beginPath();
    path(ctx, LIPS_OUT.map(p));
    path(ctx, LIPS_IN.map(p));
    ctx.clip("evenodd");
    if (color) {
      // A full lip color that keeps the lips' own shine and lines.
      fillAll(ctx, "color", color, 0.75 * amount);
      fillAll(ctx, "multiply", color, 0.35 * amount);
      fillAll(ctx, "soft-light", "#ffffff", 0.2 * amount);
    } else {
      fillAll(ctx, "soft-light", "#e0306a", 0.6 * amount);
      fillAll(ctx, "multiply", "#f2b8c8", 0.35 * amount);
    }
    ctx.restore();
  }

  private blushCheeks(ctx: CanvasRenderingContext2D, p: (i: number) => P, fw: number, amount: number) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    for (const i of [205, 425]) {
      const c = p(i);
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, fw * 0.17);
      g.addColorStop(0, `rgba(255,80,120,${0.55 * amount})`);
      g.addColorStop(1, "rgba(255,80,120,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, fw * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Darker, richer hair using the hair mask (white = hair).
  private darkHair(ctx: CanvasRenderingContext2D, hairMask: HTMLCanvasElement, amount: number) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    size(this.hairC, W, H);
    const hc = this.hairC.getContext("2d")!;
    hc.globalCompositeOperation = "copy";
    hc.globalAlpha = 1;
    hc.drawImage(ctx.canvas, 0, 0);
    hc.globalCompositeOperation = "saturation";
    hc.globalAlpha = 0.55;
    hc.fillStyle = "#808080";
    hc.fillRect(0, 0, W, H);
    hc.globalCompositeOperation = "multiply";
    hc.globalAlpha = 0.8;
    hc.fillStyle = "#4a3c37";
    hc.fillRect(0, 0, W, H);
    hc.globalCompositeOperation = "soft-light";
    hc.globalAlpha = 0.7;
    hc.drawImage(this.hairC, 0, 0);
    hc.globalCompositeOperation = "destination-in";
    hc.globalAlpha = 1;
    hc.imageSmoothingEnabled = true;
    hc.drawImage(hairMask, 0, 0, W, H);
    hc.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalAlpha = amount;
    ctx.drawImage(this.hairC, 0, 0);
    ctx.restore();
  }

  // New hair color. The hair keeps its own light, shadows and shine (color blend), so it looks dyed, not painted.
  private tintHair(ctx: CanvasRenderingContext2D, hairMask: HTMLCanvasElement, color: string) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const c = this.hairC;
    size(c, W, H);
    const hc = c.getContext("2d")!;
    hc.globalAlpha = 1;
    hc.globalCompositeOperation = "copy";
    hc.drawImage(ctx.canvas, 0, 0);
    // Lift dark hair first so light colors (blonde, lilac) can show.
    hc.globalCompositeOperation = "screen";
    hc.globalAlpha = 0.5;
    hc.fillStyle = color;
    hc.fillRect(0, 0, W, H);
    hc.globalCompositeOperation = "color";
    hc.globalAlpha = 0.8;
    hc.fillRect(0, 0, W, H);
    // Bring back the hair's own strands, highlights and shadows.
    hc.globalCompositeOperation = "overlay";
    hc.globalAlpha = 0.55;
    hc.drawImage(ctx.canvas, 0, 0);
    hc.globalCompositeOperation = "soft-light";
    hc.globalAlpha = 0.5;
    hc.drawImage(ctx.canvas, 0, 0);
    hc.globalCompositeOperation = "destination-in";
    hc.globalAlpha = 1;
    hc.imageSmoothingEnabled = true;
    hc.drawImage(hairMask, 0, 0, W, H);
    hc.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(c, 0, 0);
    ctx.restore();
  }
}

function path(c: CanvasRenderingContext2D, pts: P[]) {
  pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
  c.closePath();
}
function poly(c: CanvasRenderingContext2D, pts: P[]) {
  c.beginPath();
  path(c, pts);
}
function fillAll(c: CanvasRenderingContext2D, op: GlobalCompositeOperation, color: string, alpha: number) {
  c.globalCompositeOperation = op;
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
}
function scaleAbout(pts: P[], k: number): P[] {
  const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length;
  const cy = pts.reduce((a, q) => a + q.y, 0) / pts.length;
  return pts.map((q) => ({ x: cx + (q.x - cx) * k, y: cy + (q.y - cy) * k }));
}
const grow = scaleAbout;
const shrink = scaleAbout;
