// Live video helpers for the phone: send the camera to the video service (WHIP) and play a live (WHEP).
// Both are open web standards, so the same code works with any service that speaks them.

export type LiveComment = { id: number; user_id: string; name: string; pic: string | null; body: string; created_at: string };
export type LiveRow = {
  id: string;
  host_id: string;
  title: string;
  host_name: string;
  host_pic: string | null;
  host_link: string | null;
  status: "starting" | "live" | "ended";
  comments_on: boolean;
  heart_count: number;
  viewer_count: number;
  peak_viewers: number;
  play_url: string | null;
  started_at: string | null;
  paused?: boolean;
  host_seen_at?: string;
};

export const COMMENT_MAX = 150;
export const TITLE_MAX = 80;

function waitIce(pc: RTCPeerConnection, ms = 1500) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise<void>((done) => {
    const t = setTimeout(done, ms);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") {
        clearTimeout(t);
        done();
      }
    });
  });
}

async function exchange(pc: RTCPeerConnection, url: string) {
  await pc.setLocalDescription(await pc.createOffer());
  await waitIce(pc);
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/sdp" }, body: pc.localDescription!.sdp });
  if (!r.ok) throw new Error(`Live service answered ${r.status}`);
  const where = r.headers.get("Location");
  await pc.setRemoteDescription({ type: "answer", sdp: await r.text() });
  return where ? new URL(where, url).toString() : null;
}

export type Link = { pc: RTCPeerConnection; stop: () => void };

// Send the camera and microphone. The phone keeps sending until stop() is called.
export async function publish(stream: MediaStream, url: string, onState?: (s: RTCPeerConnectionState) => void): Promise<Link> {
  const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }], bundlePolicy: "max-bundle" });
  for (const track of stream.getTracks()) pc.addTransceiver(track, { direction: "sendonly", streams: [stream] });
  if (onState) pc.addEventListener("connectionstatechange", () => onState(pc.connectionState));
  const where = await exchange(pc, url);
  return {
    pc,
    stop: () => {
      if (where) fetch(where, { method: "DELETE" }).catch(() => {});
      pc.close();
    },
  };
}

// Swap the camera (front/back) without stopping the live.
export async function swapCamera(link: Link, stream: MediaStream) {
  for (const s of link.pc.getSenders()) {
    const t = stream.getTracks().find((x) => x.kind === s.track?.kind);
    if (t) await s.replaceTrack(t);
  }
}

// Play a live into a <video>.
export async function play(url: string, video: HTMLVideoElement, onState?: (s: RTCPeerConnectionState) => void): Promise<Link> {
  const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }], bundlePolicy: "max-bundle" });
  pc.addTransceiver("video", { direction: "recvonly" });
  pc.addTransceiver("audio", { direction: "recvonly" });
  const media = new MediaStream();
  pc.addEventListener("track", (e) => {
    media.addTrack(e.track);
    video.srcObject = media;
    video.play().catch(() => {});
  });
  if (onState) pc.addEventListener("connectionstatechange", () => onState(pc.connectionState));
  const where = await exchange(pc, url);
  return {
    pc,
    stop: () => {
      if (where) fetch(where, { method: "DELETE" }).catch(() => {});
      pc.close();
    },
  };
}

// 0:07, 12:45, 1:02:09
export function clock(secs: number) {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// 1.2K, 3.4M
export function short(n: number) {
  if (n < 1000) return String(n);
  if (n < 1e6) return `${(n / 1000).toFixed(n < 1e4 ? 1 : 0).replace(/\.0$/, "")}K`;
  return `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
}
