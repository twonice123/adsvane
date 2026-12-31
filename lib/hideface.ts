// "Hide face" effects: cover or scramble the face so people can't tell who it is.
// Pixel face and Blur face scramble the real face; Bear and Robot draw a full mask over it
// that follows the head and opens its mouth when you talk. All drawn in our own code.
import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const HIDE_IDS = ["pixel", "blurface", "bear", "robot"];

let tmp: HTMLCanvasElement | null = null;
const scratch = (w: number, h: number) => {
  if (!tmp) tmp = document.createElement("canvas");
  if (tmp.width !== w || tmp.height !== h) {
    tmp.width = w;
    tmp.height = h;
  }
  return tmp;
};

export function drawHide(ctx: CanvasRenderingContext2D, id: string, lm: NormalizedLandmark[], W: number, H: number, t: number) {
  const p = (i: number) => ({ x: lm[i].x * W, y: lm[i].y * H });
  let a = p(234);
  let b = p(454);
  if (b.x < a.x) [a, b] = [b, a];
  const fw = Math.hypot(b.x - a.x, b.y - a.y);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  // Face center: between the eyes and the chin.
  const top = p(10);
  const chin = p(152);
  const cx = (top.x + chin.x) / 2;
  const cy = (top.y + chin.y) / 2;
  const fh = Math.hypot(chin.x - top.x, chin.y - top.y);
  // How open the mouth is (0 closed .. 1 wide open).
  const lipT = p(13);
  const lipB = p(14);
  const open = Math.min(1, Math.max(0, (Math.hypot(lipB.x - lipT.x, lipB.y - lipT.y) / fh - 0.02) * 6));

  if (id === "pixel" || id === "blurface") {
    // The face outline, a bit bigger so the hairline and ears are covered too.
    const grow = 1.22;
    const pts = OVAL.map((i) => {
      const q = p(i);
      return { x: cx + (q.x - cx) * grow, y: cy + (q.y - cy) * grow - fh * 0.06 };
    });
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (const q of pts) {
      x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
    }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 4 || bh < 4) return;
    const blocks = id === "pixel" ? 11 : 7;
    const sw = blocks;
    const sh = Math.max(1, Math.round((blocks * bh) / bw));
    const s = scratch(sw, sh);
    const sc = s.getContext("2d")!;
    sc.imageSmoothingEnabled = true;
    sc.drawImage(ctx.canvas, x0, y0, bw, bh, 0, 0, sw, sh);
    ctx.save();
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.clip();
    ctx.imageSmoothingEnabled = id !== "pixel";
    if (id === "blurface") ctx.filter = "blur(6px)";
    ctx.drawImage(s, 0, 0, sw, sh, x0, y0, bw, bh);
    ctx.filter = "none";
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(cx, cy - fh * 0.04);
  ctx.rotate(ang);
  const R = fw * 0.72; // mask radius, a bit wider than the face
  if (id === "bear") bear(ctx, R, open, t);
  else if (id === "robot") robot(ctx, R, open, t);
  ctx.restore();
}

function bear(c: CanvasRenderingContext2D, R: number, open: number, t: number) {
  const fur = "#8a5a3b";
  const dark = "#5e3a24";
  const light = "#e8c9a4";
  // Ears.
  for (const sx of [-1, 1]) {
    c.fillStyle = fur;
    c.beginPath();
    c.arc(sx * R * 0.72, -R * 0.78, R * 0.34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#d99a86";
    c.beginPath();
    c.arc(sx * R * 0.72, -R * 0.78, R * 0.19, 0, Math.PI * 2);
    c.fill();
  }
  // Head.
  const g = c.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.2, 0, 0, R * 1.15);
  g.addColorStop(0, "#a8724d");
  g.addColorStop(1, fur);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, R, R * 1.08, 0, 0, Math.PI * 2);
  c.fill();
  // Muzzle.
  c.fillStyle = light;
  c.beginPath();
  c.ellipse(0, R * 0.4, R * 0.48, R * 0.38, 0, 0, Math.PI * 2);
  c.fill();
  // Eyes (blink every few seconds).
  const blink = (t / 1000) % 4 < 0.12 ? 0.15 : 1;
  for (const sx of [-1, 1]) {
    c.fillStyle = "#1c120c";
    c.beginPath();
    c.ellipse(sx * R * 0.36, -R * 0.12, R * 0.11, R * 0.13 * blink, 0, 0, Math.PI * 2);
    c.fill();
    if (blink === 1) {
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(sx * R * 0.36 - R * 0.03, -R * 0.17, R * 0.035, 0, Math.PI * 2);
      c.fill();
    }
  }
  // Cheeks.
  c.fillStyle = "rgba(236,120,120,.35)";
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.ellipse(sx * R * 0.6, R * 0.22, R * 0.13, R * 0.08, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Nose.
  c.fillStyle = dark;
  c.beginPath();
  c.ellipse(0, R * 0.22, R * 0.15, R * 0.1, 0, 0, Math.PI * 2);
  c.fill();
  // Mouth: opens when you talk.
  c.strokeStyle = dark;
  c.lineWidth = R * 0.04;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, R * 0.32);
  c.lineTo(0, R * 0.44);
  c.stroke();
  if (open > 0.08) {
    c.fillStyle = "#6b1f2a";
    c.beginPath();
    c.ellipse(0, R * 0.53, R * 0.17, R * 0.04 + R * 0.16 * open, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#e46a7c";
    c.beginPath();
    c.ellipse(0, R * 0.53 + R * 0.1 * open, R * 0.1, R * 0.05 * open, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    c.beginPath();
    c.arc(-R * 0.09, R * 0.44, R * 0.09, 0.1 * Math.PI, 0.9 * Math.PI);
    c.arc(R * 0.09, R * 0.44, R * 0.09, 0.1 * Math.PI, 0.9 * Math.PI);
    c.stroke();
  }
}

function robot(c: CanvasRenderingContext2D, R: number, open: number, t: number) {
  // Antenna.
  c.strokeStyle = "#9aa3ad";
  c.lineWidth = R * 0.05;
  c.beginPath();
  c.moveTo(0, -R * 1.05);
  c.lineTo(0, -R * 1.35);
  c.stroke();
  const pulse = 0.5 + 0.5 * Math.sin(t / 250);
  c.fillStyle = `rgba(255,${80 + 100 * pulse},90,1)`;
  c.beginPath();
  c.arc(0, -R * 1.4, R * 0.09, 0, Math.PI * 2);
  c.fill();
  // Ear bolts.
  c.fillStyle = "#7d8792";
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.roundRect(sx * R * 1.02 - R * 0.1, -R * 0.25, R * 0.2, R * 0.5, R * 0.06);
    c.fill();
  }
  // Head plate.
  const g = c.createLinearGradient(-R, -R, R, R);
  g.addColorStop(0, "#e9edf1");
  g.addColorStop(0.5, "#b9c1ca");
  g.addColorStop(1, "#8c96a1");
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(-R, -R * 1.08, R * 2, R * 2.1, R * 0.38);
  c.fill();
  c.strokeStyle = "#6f7883";
  c.lineWidth = R * 0.035;
  c.stroke();
  // Screws.
  c.fillStyle = "#6f7883";
  for (const [x, y] of [[-0.8, -0.88], [0.8, -0.88], [-0.8, 0.85], [0.8, 0.85]]) {
    c.beginPath();
    c.arc(x * R, y * R, R * 0.045, 0, Math.PI * 2);
    c.fill();
  }
  // Visor with glowing eyes.
  c.fillStyle = "#1b2230";
  c.beginPath();
  c.roundRect(-R * 0.78, -R * 0.42, R * 1.56, R * 0.52, R * 0.22);
  c.fill();
  c.shadowColor = "#35e0ff";
  c.shadowBlur = R * 0.25;
  c.fillStyle = "#6ff0ff";
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.ellipse(sx * R * 0.36, -R * 0.16, R * 0.16, R * 0.12, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.shadowBlur = 0;
  // Mouth grill: bars light up as you talk.
  const bars = 7;
  const bw = (R * 1.0) / bars;
  for (let i = 0; i < bars; i++) {
    const mid = 1 - Math.abs(i - (bars - 1) / 2) / bars;
    const h = R * (0.08 + 0.32 * open * mid);
    c.fillStyle = open > 0.08 ? "#6ff0ff" : "#3b4656";
    c.beginPath();
    c.roundRect(-R * 0.5 + i * bw + bw * 0.15, R * 0.5 - h / 2, bw * 0.7, h, bw * 0.3);
    c.fill();
  }
}
