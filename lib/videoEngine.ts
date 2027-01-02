// Goozio's video engine: shrinks (and, from the editor, cuts, crops and draws on) videos in the browser
// before upload, much faster than playing them through, using the phone's own video encoder (WebCodecs)
// through the free Mediabunny library (MPL-2.0). Returns null when this phone can't, so callers fall back
// to the older play-and-record way.

// Posted videos: up to 3 minutes, Full HD (1080 x 1920) at most, about 26 MB a minute: sharp and clear on
// phone screens, like the big short-video apps (Jan 2 2027: raised from 720p at 1.4 Mbps, which looked soft).
export const MAX_VIDEO_SECONDS = 180;
export const OUT_SHORT = 1080;
export const OUT_LONG = 1920;
export const OUT_VIDEO_BITRATE = 3_500_000;
export const OUT_AUDIO_BITRATE = 128_000;
// Already this small (bits per second, all in) and no bigger than 1080p: post it as it is.
const SMALL_ENOUGH_BPS = 4_000_000;

export function outSize(w: number, h: number) {
  const s = Math.min(1, OUT_SHORT / Math.min(w, h), OUT_LONG / Math.max(w, h));
  return { W: Math.max(2, Math.round((w * s) / 2) * 2), H: Math.max(2, Math.round((h * s) / 2) * 2) };
}

export type Mix = { url: string; volume: number };
export type EngineJob = {
  file: File;
  start?: number; // seconds into the source
  end?: number;
  crop?: { x: number; y: number; w: number; h: number }; // fractions of the picture
  filter?: string; // CSS/canvas filter for a colour look
  draw?: (ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, W: number, H: number, t: number) => void; // t = seconds into the source
  keepSound?: boolean;
  mix?: Mix[]; // music and voice-over, starting with the video
  onProgress?: (pct: number) => void;
  force?: boolean; // re-encode even if already small
};

type MB = typeof import("mediabunny");
let mbp: Promise<MB> | null = null;
const mb = () => (mbp ||= import("mediabunny"));

export function engineAvailable() {
  return typeof window !== "undefined" && "VideoEncoder" in window && "VideoDecoder" in window;
}

// Reads how long a video is and its size, quickly (without playing it).
export async function probeVideo(file: File): Promise<{ seconds: number; width: number; height: number } | null> {
  if (!engineAvailable()) return null;
  try {
    const M = await mb();
    const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track) return null;
    return { seconds: await input.computeDuration(), width: track.displayWidth, height: track.displayHeight };
  } catch {
    return null;
  }
}

async function decodeMix(m: Mix, rate: number, channels: number) {
  const buf = await (await fetch(m.url)).arrayBuffer();
  const ctx = new OfflineAudioContext(channels, 1, rate);
  const ab = await ctx.decodeAudioData(buf);
  return { ab, volume: m.volume };
}

// Returns the new file, the original (when it was already small and nothing changes), or null when this
// phone can't use the engine.
export async function runEngine(job: EngineJob): Promise<File | null> {
  if (!engineAvailable()) return null;
  const M = await mb();
  const input = new M.Input({ source: new M.BlobSource(job.file), formats: M.ALL_FORMATS });
  try {
    const vt = await input.getPrimaryVideoTrack();
    if (!vt) return null;
    const at = await input.getPrimaryAudioTrack();
    const total = await input.computeDuration();
    const start = Math.max(0, job.start || 0);
    const end = Math.min(total, job.end || total, start + MAX_VIDEO_SECONDS);
    const sw = vt.displayWidth, sh = vt.displayHeight;
    const c = job.crop && (job.crop.w < 0.999 || job.crop.h < 0.999) ? job.crop : null;
    const cw = c ? Math.round(sw * c.w) : sw, ch = c ? Math.round(sh * c.h) : sh;
    const { W, H } = outSize(cw, ch);
    const mixing = !!job.mix?.length;
    const keepSound = job.keepSound !== false;
    const plain = !c && !job.filter && !job.draw && !mixing && keepSound && start < 0.05 && end > total - 0.05;
    // Nothing to change and already small: keep the file as it is.
    if (plain && !job.force && Math.max(sw, sh) <= OUT_LONG && Math.min(sw, sh) <= OUT_SHORT && (job.file.size * 8) / Math.max(1, total) <= SMALL_ENOUGH_BPS) return job.file;
    if (mixing && !at) return null; // no sound track to mix into: the older way handles it

    const videoCodec = await M.getFirstEncodableVideoCodec(["avc"], { width: W, height: H, bitrate: OUT_VIDEO_BITRATE });
    if (!videoCodec) return null;
    const audioCodec = at ? await M.getFirstEncodableAudioCodec(["aac", "opus"], { bitrate: OUT_AUDIO_BITRATE }) : null;
    if (at && (keepSound || mixing) && !audioCodec) return null;

    let canvas: OffscreenCanvas | HTMLCanvasElement | null = null;
    let ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null = null;
    if (job.filter || job.draw) {
      canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H });
      ctx = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
      ctx.imageSmoothingQuality = "high";
    }
    const mixes = mixing && at ? await Promise.all(job.mix!.map((m) => decodeMix(m, at.sampleRate, at.numberOfChannels).catch(() => null))) : [];

    const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: "in-memory" }), target: new M.BufferTarget() });
    const conv = await M.Conversion.init({
      input,
      output,
      trim: { start, end },
      video: {
        codec: videoCodec,
        width: W,
        height: H,
        fit: "fill",
        crop: c ? { left: Math.round(sw * c.x), top: Math.round(sh * c.y), width: cw, height: ch } : undefined,
        bitrate: new M.Quality({ bitrate: OUT_VIDEO_BITRATE }),
        frameRate: 30,
        keyFrameInterval: 2,
        forceTranscode: true,
        process: ctx
          ? (sample) => {
              ctx!.filter = job.filter || "none";
              sample.draw(ctx!, 0, 0, W, H);
              ctx!.filter = "none";
              job.draw?.(ctx!, W, H, start + sample.timestamp);
              return canvas as OffscreenCanvas;
            }
          : undefined,
        processedWidth: W,
        processedHeight: H,
      },
      audio: !at || (!keepSound && !mixing)
        ? { discard: true }
        : {
            codec: audioCodec!,
            bitrate: new M.Quality({ bitrate: OUT_AUDIO_BITRATE }),
            forceTranscode: true,
            process: mixing
              ? (s) => {
                  const n = s.numberOfFrames, chs = s.numberOfChannels;
                  const data = new Float32Array(n * chs);
                  for (let k = 0; k < chs; k++) {
                    const plane = data.subarray(k * n, (k + 1) * n);
                    if (keepSound) s.copyTo(plane, { planeIndex: k, format: "f32-planar" });
                    const off = Math.round(s.timestamp * s.sampleRate);
                    for (const m of mixes) {
                      if (!m) continue;
                      const src = m.ab.getChannelData(Math.min(k, m.ab.numberOfChannels - 1));
                      for (let i = 0; i < n; i++) {
                        const j = off + i;
                        if (j >= src.length) break;
                        plane[i] += src[j] * m.volume;
                      }
                    }
                    for (let i = 0; i < n; i++) plane[i] = Math.max(-1, Math.min(1, plane[i]));
                  }
                  return new M.AudioSample({ data, format: "f32-planar", numberOfChannels: chs, sampleRate: s.sampleRate, timestamp: s.timestamp });
                }
              : undefined,
          },
    });
    if (!conv.isValid || conv.discardedTracks.some((d) => d.track.type === "video" || (d.track.type === "audio" && (keepSound || mixing)))) return null;
    conv.onProgress = (p) => job.onProgress?.(Math.min(99, Math.round(p * 100)));
    await conv.execute();
    const buf = (output.target as InstanceType<MB["BufferTarget"]>).buffer;
    if (!buf) return null;
    const out = new File([buf], "post.mp4", { type: "video/mp4" });
    // A plain shrink that didn't save space: keep the original.
    if (plain && !job.force && out.size >= job.file.size) return job.file;
    return out;
  } catch (e) {
    console.warn("engine", e);
    return null;
  } finally {
    input.dispose?.();
  }
}

// The cover picture saved inside a song file (MP3 or M4A), made small (300 x 300 JPEG). Null if none.
export async function songCover(file: File): Promise<Blob | null> {
  try {
    const M = await mb();
    const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
    const tags = await input.getMetadataTags();
    input.dispose?.();
    const imgs = tags.images || [];
    const im = imgs.find((i) => i.kind === "coverFront") || imgs[0];
    if (!im?.data?.length) return null;
    const bmp = await createImageBitmap(new Blob([im.data.slice()], { type: im.mimeType || "image/jpeg" }));
    const s = 300;
    const c = document.createElement("canvas");
    c.width = c.height = s;
    const k = Math.max(s / bmp.width, s / bmp.height);
    c.getContext("2d")!.drawImage(bmp, (s - bmp.width * k) / 2, (s - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
    bmp.close();
    return await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
  } catch {
    return null;
  }
}
