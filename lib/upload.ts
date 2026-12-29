"use client";
import { browserClient } from "@/lib/supabase/client";

// Sends one file from the phone straight to storage, reporting progress (0-100).
// Phone connections drop, so it tries up to 3 times before giving up.
export async function uploadFile(bucket: string, path: string, file: Blob, type: string, onPct?: (pct: number) => void) {
  const sb = browserClient();
  let last: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    // A fresh login token each try (a long upload can outlast the old one).
    const { data } = await sb.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("signed-out");
    try {
      await new Promise<void>((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`);
        x.setRequestHeader("Authorization", `Bearer ${token}`);
        x.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
        x.setRequestHeader("Content-Type", type);
        x.setRequestHeader("Cache-Control", "max-age=31536000");
        x.upload.onprogress = (e) => e.lengthComputable && onPct?.(Math.min(99, Math.round((e.loaded / e.total) * 100)));
        x.onload = () => {
          // An earlier try that got through, though its answer was lost.
          if ((x.status >= 200 && x.status < 300) || (attempt > 0 && /duplicate|already exists/i.test(x.responseText))) resolve();
          else reject(new Error(`status ${x.status}: ${x.responseText.slice(0, 200)}`));
        };
        x.onerror = () => reject(new Error("network"));
        x.ontimeout = () => reject(new Error("timeout"));
        x.send(file);
      });
      onPct?.(100);
      return;
    } catch (e) {
      last = e;
      // A refused file (wrong type, too big, not allowed) won't work on a retry.
      if (e instanceof Error && /^status 4(00|01|03|13|15)/.test(e.message)) break;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  throw last;
}
