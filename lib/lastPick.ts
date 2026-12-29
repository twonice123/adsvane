// Remembers a small picture of the last photo or video picked from the gallery, on this
// phone only (localStorage), so the camera's Upload box can show it, like phone camera apps.
// A website can't look inside the gallery itself; this is only what the member picked here.
const KEY = "gz-last-pick";
const SIZE = 160;

export function readLastPick(): string {
  try {
    return localStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}

function square(src: CanvasImageSource, w: number, h: number): string {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d");
  if (!ctx || !w || !h) return "";
  const s = Math.min(w, h);
  ctx.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, SIZE, SIZE);
  return c.toDataURL("image/jpeg", 0.8);
}

function fromImage(url: string): Promise<string> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(square(img, img.naturalWidth, img.naturalHeight));
    img.onerror = () => res("");
    img.src = url;
  });
}

// A still frame from just after the start of the video.
function fromVideo(url: string): Promise<string> {
  return new Promise((res) => {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    const done = (s: string) => {
      v.removeAttribute("src");
      v.load();
      res(s);
    };
    const t = setTimeout(() => done(""), 8000);
    v.onloadeddata = () => {
      v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
    };
    v.onseeked = () => {
      clearTimeout(t);
      done(square(v, v.videoWidth, v.videoHeight));
    };
    v.onerror = () => {
      clearTimeout(t);
      done("");
    };
    v.src = url;
  });
}

export async function saveLastPick(f: File): Promise<string> {
  if (typeof window === "undefined") return "";
  const url = URL.createObjectURL(f);
  try {
    const pic = f.type.startsWith("video/") ? await fromVideo(url) : await fromImage(url);
    if (pic) {
      try {
        localStorage.setItem(KEY, pic);
      } catch {}
    }
    return pic;
  } finally {
    URL.revokeObjectURL(url);
  }
}
