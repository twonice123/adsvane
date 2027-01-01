"use client";
// "Use this sound", like short-video apps: tapping the sound under a video starts a new post with
// that sound already added. The choice waits in this tab until the editor picks it up.
import { browserClient } from "@/lib/supabase/client";

export type PickedSound = { url: string; name: string; soundId?: string; pic?: string };
const KEY = "gz-use-sound";

export function soundLabel(p: { sound?: { title: string | null } | null; biz: { name: string } }) {
  return p.sound?.title || `Original sound · ${p.biz.name}`;
}

export async function pickSound(p: { url: string; sound?: { id: string | null; title: string | null; pic?: string | null } | null; biz: { name: string } }, push: (href: string) => void) {
  let pick: PickedSound = { url: p.url, name: soundLabel(p), pic: p.sound?.pic || undefined };
  // A song from the shared library plays clean, without the video's other sounds.
  if (p.sound?.id) {
    const { data } = await browserClient().from("sounds").select("url, title, pic_url").eq("id", p.sound.id).maybeSingle();
    if (data?.url) pick = { url: data.url, name: data.title || pick.name, soundId: p.sound.id, pic: data.pic_url || pick.pic };
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pick));
  } catch {}
  window.dispatchEvent(new Event("gz:sound"));
  if (document.body.dataset.canPost) window.dispatchEvent(new Event("av:newpost"));
  else push("/dashboard?post=1");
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
