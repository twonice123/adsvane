"use client";
// "Use this sound", like short-video apps: tapping the sound under a video starts a new post with
// that sound already added. The choice waits in this tab until the editor picks it up.
import { browserClient } from "@/lib/supabase/client";

export type PickedSound = { url: string; name: string; soundId?: string; pic?: string };
const KEY = "gz-use-sound";

export function soundLabel(p: { sound?: { title: string | null } | null; biz: { name: string } }) {
  return p.sound?.title || `Original sound · ${p.biz.name}`;
}

function save(pick: PickedSound) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pick));
  } catch {}
  window.dispatchEvent(new Event("gz:sound"));
}

// Opens the camera at once, on the page the member is on (no page load), so Back returns there.
export function pickSound(p: { url: string; sound?: { id: string | null; title: string | null; pic?: string | null } | null; biz: { name: string } }, push: (href: string) => void) {
  const pick: PickedSound = { url: p.url, name: soundLabel(p), pic: p.sound?.pic || undefined };
  save(pick);
  // The video under the camera goes quiet, and plays on when the camera closes.
  const stopped = [...document.querySelectorAll("video")].filter((v) => !v.paused);
  stopped.forEach((v) => v.pause());
  window.addEventListener("gz:postclose", () => stopped.forEach((v) => v.isConnected && v.play().catch(() => {})), { once: true });
  if (document.body.dataset.canPost) window.dispatchEvent(new Event("av:newpost"));
  else if (window.dispatchEvent(new Event("gz:post", { cancelable: true }))) {
    // Camera lives on another page: closing it will come back here.
    try {
      sessionStorage.setItem("gz-post-back", "1");
    } catch {}
    push("/dashboard?post=1");
  }
  // A song from the shared library plays clean, without the video's other sounds; it is swapped in
  // as soon as it is found, without holding up the camera.
  const id = p.sound?.id;
  if (id)
    void browserClient()
      .from("sounds")
      .select("url, title, pic_url")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }: { data: { url: string; title: string | null; pic_url: string | null } | null }) => {
        if (data?.url && pendingSound()?.url === pick.url) save({ url: data.url, name: data.title || pick.name, soundId: id, pic: data.pic_url || pick.pic });
      });
}

export function pendingSound(): PickedSound | null {
  try {
    const s = sessionStorage.getItem(KEY);
    return s ? (JSON.parse(s) as PickedSound) : null;
  } catch {
    return null;
  }
}
export function clearSound() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event("gz:sound"));
}
