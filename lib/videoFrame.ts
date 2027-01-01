"use client";

// Still pictures from a video: used for the grid cover when posting, and by Edit cover.

type RVFC = HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number };

/** Move the video to a moment and wait until that picture is really on screen
 *  (phones report "seeked" before the new picture is drawn, which gave black covers). */
export function seekTo(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      v.removeEventListener("seeked", onSeeked);
      resolve();
    };
    const onSeeked = () => {
      const rv = v as RVFC;
      if (rv.requestVideoFrameCallback) {
        rv.requestVideoFrameCallback(() => finish());
        setTimeout(finish, 400);
      } else setTimeout(finish, 60);
    };
    v.addEventListener("seeked", onSeeked);
    setTimeout(finish, 4000);
    v.currentTime = Math.max(0, t);
  });
}

/** Draw the video's current picture, at most maxSide pixels on its long side. */
export function drawFrame(v: HTMLVideoElement, maxSide = 1080): HTMLCanvasElement | null {
  if (!v.videoWidth || !v.videoHeight) return null;
  const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(v.videoWidth * scale);
  c.height = Math.round(v.videoHeight * scale);
  c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
  return c;
}

/** True when a picture is almost all black (a fade-in or a blank first moment). */
export function isDark(c: HTMLCanvasElement): boolean {
  try {
    const s = document.createElement("canvas");
    s.width = 24;
    s.height = 24;
    const x = s.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(c, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return sum / (d.length / 4) < 22;
  } catch {
    return false;
  }
}

export const toJpeg = (c: HTMLCanvasElement) => new Promise<Blob | null>((r) => c.toBlob((b) => r(b), "image/jpeg", 0.82));

/** The first moment of the video that isn't black, as a JPEG. */
export async function firstGoodFrame(v: HTMLVideoElement): Promise<Blob | null> {
  const len = isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
  const times = [0.1, 0.5, 1, 2, 3, len * 0.25, len * 0.5].filter((t, i, a) => t < len && a.indexOf(t) === i);
  let first: HTMLCanvasElement | null = null;
  for (const t of times) {
    await seekTo(v, t);
    const c = drawFrame(v);
    if (!c) continue;
    if (!first) first = c;
    if (!isDark(c)) return toJpeg(c);
  }
  return first ? toJpeg(first) : null;
}
