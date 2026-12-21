"use client";
import { createBrowserClient } from "@supabase/ssr";
import { KEEP_COOKIE, keepOpts } from "./keep";

function readCookies() {
  if (typeof document === "undefined") return [];
  return document.cookie
    .split(/;\s*/)
    .filter(Boolean)
    .map((c) => {
      const i = c.indexOf("=");
      const name = decodeURIComponent(i < 0 ? c : c.slice(0, i));
      const raw = i < 0 ? "" : c.slice(i + 1);
      let value = raw;
      try {
        value = decodeURIComponent(raw);
      } catch {}
      return { name, value };
    });
}

type CookieOpts = { path?: string; domain?: string; maxAge?: number; expires?: Date | string | number; sameSite?: string | boolean; secure?: boolean };

function writeCookie(name: string, value: string, o: CookieOpts = {}) {
  let s = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=${o.path || "/"}`;
  if (o.domain) s += `; Domain=${o.domain}`;
  if (typeof o.maxAge === "number") s += `; Max-Age=${Math.floor(o.maxAge)}`;
  if (o.expires) s += `; Expires=${new Date(o.expires).toUTCString()}`;
  if (o.sameSite) s += `; SameSite=${o.sameSite === true ? "Strict" : o.sameSite}`;
  if (o.secure) s += "; Secure";
  document.cookie = s;
}

// Supabase in the browser, signed in as the visitor. Used for big uploads
// (videos) that go straight to storage instead of through our server.
let client: ReturnType<typeof createBrowserClient> | null = null;
export function browserClient() {
  if (!client)
    client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      cookies: {
        getAll: () => readCookies(),
        setAll(toSet) {
          const keep = readCookies().find((c) => c.name === KEEP_COOKIE)?.value !== "0";
          toSet.forEach(({ name, value, options }) => writeCookie(name, value, keepOpts(keep, value, options as CookieOpts)));
        },
      },
    });
  return client;
}

// Settings > Save login info. Off: forget the login when the browser closes.
export function setKeepLogin(on: boolean) {
  writeCookie(KEEP_COOKIE, on ? "1" : "0", { maxAge: 400 * 86400, sameSite: "Lax", secure: location.protocol === "https:" });
  // Re-save the current login cookies with the new setting.
  const keep = on;
  readCookies()
    .filter((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"))
    .forEach((c) => writeCookie(c.name, c.value, keepOpts(keep, c.value, { maxAge: 400 * 86400, sameSite: "Lax", secure: location.protocol === "https:" })));
}
