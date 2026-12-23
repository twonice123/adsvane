// Sharing with the business's picture attached, so the phone's share sheet shows it in its round
// preview (a plain link always gets the phone's own gray icon there).
// The picture is fetched ahead of time: phones only allow sharing right after a tap.
const cache = new Map<string, Promise<File | null>>();

export function prefetchPic(url: string | null | undefined, name: string): Promise<File | null> {
  if (!url) return Promise.resolve(null);
  let p = cache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (!b || !b.type.startsWith("image/")) return null;
        const ext = b.type.split("/")[1]?.replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "") || "jpg";
        return new File([b], `${name.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "") || "goozio"}.${ext}`, { type: b.type });
      })
      .catch(() => null);
    cache.set(url, p);
  }
  return p;
}

// Returns true when the share sheet opened (and the person shared), false when sharing is not available,
// and throws when the person closed the sheet.
export async function shareWithPic(o: { title: string; text?: string; url: string; pic?: string | null }): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.share) return false;
  const file = o.pic ? await Promise.race([prefetchPic(o.pic, o.title), new Promise<null>((r) => setTimeout(() => r(null), 300))]) : null;
  if (file && navigator.canShare?.({ files: [file] })) {
    // With a picture, many apps ignore the separate link, so the link goes in the words too.
    await navigator.share({ title: o.title, text: `${o.text ? o.text + "\n" : ""}${o.url}`, files: [file] });
    return true;
  }
  await navigator.share({ title: o.title, text: o.text, url: o.url });
  return true;
}
