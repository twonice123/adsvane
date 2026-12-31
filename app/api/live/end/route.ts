import { endLive } from "@/lib/live-server";

// The host's phone left the live page (closed the tab, locked the screen for good): end the live.
export async function POST(req: Request) {
  return endLive(new URL(req.url).searchParams.get("id"));
}
