// Turns a browser's "user agent" into a friendly device name, like "iPhone · Safari".
export function deviceName(ua: string | null | undefined): { name: string; kind: "phone" | "tablet" | "computer" } {
  const s = ua || "";
  let dev = "Unknown device";
  let kind: "phone" | "tablet" | "computer" = "computer";
  const android = /Android/i.test(s);
  if (/iPhone/i.test(s)) { dev = "iPhone"; kind = "phone"; }
  else if (/iPad/i.test(s)) { dev = "iPad"; kind = "tablet"; }
  else if (android) {
    const m = s.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build|\))/i);
    const model = m?.[1]?.trim();
    const samsung = model && /^SM-/i.test(model);
    kind = /Mobile/i.test(s) ? "phone" : "tablet";
    dev = model && !/^K$|wv/i.test(model) ? (samsung ? `Samsung ${model}` : model) : kind === "phone" ? "Android phone" : "Android tablet";
  } else if (/Windows/i.test(s)) dev = "Windows computer";
  else if (/Macintosh|Mac OS X/i.test(s)) dev = "Mac";
  else if (/CrOS/i.test(s)) dev = "Chromebook";
  else if (/Linux/i.test(s)) dev = "Linux computer";
  let app = "";
  if (/Goozio/i.test(s)) app = "Goozio app";
  else if (/SamsungBrowser/i.test(s)) app = "Samsung Internet";
  else if (/Edg\//i.test(s)) app = "Edge";
  else if (/OPR\/|Opera/i.test(s)) app = "Opera";
  else if (/Firefox|FxiOS/i.test(s)) app = "Firefox";
  else if (/CriOS|Chrome/i.test(s)) app = "Chrome";
  else if (/Safari/i.test(s)) app = "Safari";
  return { name: app ? `${dev} · ${app}` : dev, kind };
}

export function loginMethod(m: string | null | undefined) {
  const s = m || "";
  if (/totp/.test(s)) return "Authenticated with password and 2FA";
  if (/password/.test(s)) return "Authenticated with password";
  if (/otp|magiclink|email/.test(s)) return "Authenticated with email link";
  if (/oauth/.test(s)) return "Authenticated with a linked account";
  return "Authenticated";
}

export function when(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
