"use client";
import { browserClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/lib/data";
import { compressVideo, shrinkPhoto } from "@/lib/media";

export const STORY_SECONDS = 30;
const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

// How long a video is, and a still picture from its first moment.
function inspect(file: File): Promise<{ seconds: number; poster: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    let seconds = NaN;
    let finished = false;
    const done = (poster: Blob | null) => {
      if (finished) return;
      finished = true;
      URL.revokeObjectURL(url);
      resolve({ seconds, poster });
    };
    v.onloadedmetadata = () => {
      seconds = v.duration;
      v.currentTime = Math.min(0.1, (v.duration || 1) / 2);
    };
    v.onseeked = () => {
      try {
        const s = Math.min(1, 1080 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * s);
        c.height = Math.round(v.videoHeight * s);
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

// Upload a story-sized photo or video (≤30 s) to the business's folder.
// prefix "story" for stories, "hl" for highlights. Returns storage paths.
export async function uploadStoryFile(
  businessId: string,
  f: File,
  prefix: "story" | "hl",
  status: (msg: string) => void
): Promise<{ path: string; poster: string } | { error: string }> {
  const sb = browserClient();
  const id = crypto.randomUUID();
  const isVideo = f.type.startsWith("video/");
  if (isVideo && !VIDEO_EXT[f.type]) return { error: "Please use an MP4 or MOV video." };
  if (isVideo) {
    const i = await inspect(f);
    if (!(i.seconds <= STORY_SECONDS + 0.5)) {
      return {
        error: Number.isFinite(i.seconds)
          ? `Videos can be up to ${STORY_SECONDS} seconds. That video is ${Math.round(i.seconds)} seconds.`
          : "We couldn't read that video. Please try an MP4 or MOV video.",
      };
    }
    let file = f;
    if (f.size > 6 * 1024 * 1024) {
      status("Making the video smaller…");
      file = (await compressVideo(f, undefined, STORY_SECONDS)).file;
      status("");
    }
    const path = `${businessId}/${prefix}-${id}.${VIDEO_EXT[file.type] || VIDEO_EXT[f.type] || "mp4"}`;
    const up = await sb.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type || f.type, cacheControl: "31536000" });
    if (up.error) throw up.error;
    let poster = "";
    if (i.poster) {
      poster = `${businessId}/${prefix}-${id}.jpg`;
      const pu = await sb.storage.from(PHOTO_BUCKET).upload(poster, i.poster, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (pu.error) poster = "";
    }
    return { path, poster };
  }
  const pic = await shrinkPhoto(f, "story");
  if (pic.type !== "image/jpeg") return { error: "Please pick a photo (JPG or PNG) or a video." };
  const path = `${businessId}/${prefix}-${id}.jpg`;
  const up = await sb.storage.from(PHOTO_BUCKET).upload(path, pic, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (up.error) throw up.error;
  return { path, poster: "" };
}
