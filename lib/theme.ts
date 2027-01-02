import type { CSSProperties } from "react";

// Page colors a business picks for its own page (Edit profile > Page colors).
// Only #rrggbb colors are stored, so nothing else can get into the page's CSS.
// No theme (null) = the normal Goozio purple-pink look.

export type Theme = {
  preset?: string;
  /** page background: 1 color, or 2-3 colors mixed top to bottom */
  page: string[];
  /** Contact button (and the selected tab, the + badge): 1-3 colors */
  button: string[];
  name: string;
  bio: string;
  /** highlight names */
  hl: string;
  /** the round icon buttons and the category tag */
  icon: string;
  /** website and address writing */
  link: string;
};

export const THEME_PARTS: { key: keyof Omit<Theme, "preset">; label: string; mix?: boolean; on: "page" | "white" }[] = [
  { key: "page", label: "Background", mix: true, on: "page" },
  { key: "button", label: "Contact button", mix: true, on: "page" },
  { key: "name", label: "Name", on: "page" },
  { key: "bio", label: "Bio writing", on: "page" },
  { key: "hl", label: "Highlight names", on: "page" },
  { key: "icon", label: "Icons and category", on: "white" },
  { key: "link", label: "Website and address", on: "white" },
];

export const GOOZIO: Theme = {
  preset: "goozio",
  page: ["#f3edfc", "#fdf2f8"],
  button: ["#4c3a99", "#8a3fb8", "#d0468f"],
  name: "#0d0b12",
  bio: "#3d3848",
  hl: "#0d0b12",
  icon: "#5a48a8",
  link: "#4c3a99",
};

export const PRESETS: { id: string; label: string; t: Theme }[] = [
  { id: "goozio", label: "Goozio", t: GOOZIO },
  { id: "sunset", label: "Sunset", t: { page: ["#fff1eb", "#ffe1e6"], button: ["#ff5f6d", "#ffc371"], name: "#7a1f2b", bio: "#5b3a3f", hl: "#7a1f2b", icon: "#e0475b", link: "#c2364a" } },
  { id: "midnight", label: "Midnight", t: { page: ["#0f0c1d", "#1d1538"], button: ["#8a3fb8", "#d0468f"], name: "#ffffff", bio: "#e6e1f2", hl: "#ffffff", icon: "#8a3fb8", link: "#6a3fb5" } },
  { id: "classic", label: "Black and white", t: { page: ["#ffffff"], button: ["#111111"], name: "#111111", bio: "#333333", hl: "#111111", icon: "#111111", link: "#111111" } },
  { id: "noir", label: "Red and black", t: { page: ["#1a0a0c", "#3a0d12"], button: ["#e11d2e", "#8b0f1a"], name: "#ffffff", bio: "#f3dede", hl: "#ffffff", icon: "#c8102e", link: "#c8102e" } },
  { id: "ocean", label: "Ocean", t: { page: ["#e6f6ff", "#e9f0ff"], button: ["#0072ff", "#00c6ff"], name: "#0b3a66", bio: "#2f4a63", hl: "#0b3a66", icon: "#0a6fd6", link: "#0a6fd6" } },
  { id: "mint", label: "Mint", t: { page: ["#ecfbf3", "#f3fbe9"], button: ["#11998e", "#38ef7d"], name: "#0f4d3a", bio: "#2e5446", hl: "#0f4d3a", icon: "#138a63", link: "#138a63" } },
  { id: "gold", label: "Gold", t: { page: ["#141110", "#2a2117"], button: ["#bf953f", "#fcf6ba", "#b38728"], name: "#f5e6c4", bio: "#e9dcc0", hl: "#f5e6c4", icon: "#a77b26", link: "#8a6420" } },
  { id: "candy", label: "Pink candy", t: { page: ["#fff0f7", "#fde4f2"], button: ["#ff6fb5", "#ff9a8b"], name: "#8a1c5a", bio: "#6b3a55", hl: "#8a1c5a", icon: "#e0559b", link: "#c23b84" } },
  { id: "neon", label: "Neon", t: { page: ["#0b0b1a", "#14142b"], button: ["#00c9a7", "#9b5de5", "#f15bb5"], name: "#ffffff", bio: "#d9d9f0", hl: "#ffffff", icon: "#9b5de5", link: "#7b3fd0" } },
  { id: "peach", label: "Peach", t: { page: ["#fff6ee"], button: ["#f7971e", "#ffd200"], name: "#6b3a12", bio: "#6b5040", hl: "#6b3a12", icon: "#e07b0f", link: "#b8620a" } },
  { id: "royal", label: "Royal blue", t: { page: ["#0a1a3f", "#1b2f6b"], button: ["#ffffff"], name: "#ffffff", bio: "#dbe4ff", hl: "#ffffff", icon: "#1b3fa0", link: "#1b3fa0" } },
];

/** colors to pick from for any part */
export const SWATCHES = [
  "#ffffff", "#f5f5f5", "#111111", "#3d3848", "#4c3a99", "#8a3fb8", "#d0468f", "#ff6fb5",
  "#e11d2e", "#ff5f6d", "#f7971e", "#ffd200", "#bf953f", "#38ef7d", "#11998e", "#00c6ff",
  "#0072ff", "#1b2f6b", "#7f5af0", "#fdf2f8", "#fff1eb", "#ecfbf3", "#e6f6ff", "#0f0c1d",
];

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : null);
const list = (v: unknown, fb: string[]) => {
  const out = Array.isArray(v) ? v.map(hex).filter((x): x is string => !!x).slice(0, 3) : [];
  return out.length ? out : fb;
};

/** Accepts anything (from the database or a form) and returns a safe theme, or null for the Goozio look. */
export function cleanTheme(raw: unknown): Theme | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.preset === "goozio") return null;
  const t: Theme = {
    page: list(r.page, GOOZIO.page),
    button: list(r.button, GOOZIO.button),
    name: hex(r.name) || GOOZIO.name,
    bio: hex(r.bio) || GOOZIO.bio,
    hl: hex(r.hl) || GOOZIO.hl,
    icon: hex(r.icon) || GOOZIO.icon,
    link: hex(r.link) || GOOZIO.link,
  };
  if (typeof r.preset === "string" && PRESETS.some((p) => p.id === r.preset)) t.preset = r.preset;
  return t;
}

function rgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lum(h: string) {
  const [r, g, b] = rgb(h).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** average of a few colors */
export function mixOf(cs: string[]) {
  const all = cs.map(rgb);
  const avg = [0, 1, 2].map((i) => Math.round(all.reduce((s, c) => s + c[i], 0) / all.length));
  return "#" + avg.map((c) => c.toString(16).padStart(2, "0")).join("");
}
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** black or white writing, whichever reads better on these colors */
export const inkOn = (cs: string[]) => (contrast("#ffffff", mixOf(cs)) >= 2.5 || contrast("#ffffff", mixOf(cs)) >= contrast("#111111", mixOf(cs)) ? "#ffffff" : "#111111");
export const isDark = (cs: string[]) => inkOn(cs) === "#ffffff";

export function fill(cs: string[], deg = 135) {
  return cs.length === 1 ? cs[0] : `linear-gradient(${deg}deg,${cs.join(",")})`;
}

/** True when a part is hard to read where it sits. */
export function hardToRead(t: Theme, key: "name" | "bio" | "hl" | "icon" | "link") {
  const under = key === "icon" || key === "link" ? "#ffffff" : mixOf(t.page);
  return contrast(t[key], under) < 2;
}

/** CSS variables for the profile top (writing that would be unreadable falls back to black or white). */
export function themeVars(t: Theme): CSSProperties {
  const auto = inkOn(t.page);
  const safe = (k: "name" | "bio" | "hl") => (contrast(t[k], mixOf(t.page)) < 1.5 ? auto : t[k]);
  const safeW = (k: "icon" | "link") => (contrast(t[k], "#ffffff") < 1.5 ? "#111111" : t[k]);
  return {
    "--t-btn": fill(t.button, 90),
    "--t-btn-ink": inkOn(t.button),
    "--t-name": safe("name"),
    "--t-bio": safe("bio"),
    "--t-hl": safe("hl"),
    "--t-icon": safeW("icon"),
    "--t-link": safeW("link"),
    "--t-muted": auto === "#ffffff" ? "rgba(255,255,255,.75)" : "#6f6a7a",
  } as CSSProperties;
}

/** The page background, as a CSS rule for the whole page. */
export function pageCss(t: Theme) {
  const muted = isDark(t.page) ? "rgba(255,255,255,.75)" : "#6f6a7a";
  const bg = `${t.page[0]} ${t.page.length > 1 ? `linear-gradient(180deg,${t.page.join(",")})` : "none"} fixed`;
  // the top bar sits on the same background, with black or white writing (no purple band)
  return `html{background:${bg}}body>header.bar{background:${bg};--bar-ink:${inkOn(t.page)}}.bcrumb,.bcrumb a,.dwrap>.note,.dash-photos>.muted{color:${muted}!important}`;
}
