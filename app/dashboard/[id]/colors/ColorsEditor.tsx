"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GOOZIO, PRESETS, SWATCHES, THEME_PARTS, fill, hardToRead, inkOn, type Theme } from "@/lib/theme";
import { saveTheme } from "./actions";

type PartKey = (typeof THEME_PARTS)[number]["key"];
type Info = { name: string; category: string; bio: string; logo: string | null; chip: string; highlights: { title: string; cover: string | null }[] };

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);


function toHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s * 100, l * 100];
}
function toHex(h: number, s: number, l: number) {
  const S = s / 100, L = l / 100, k = (n: number) => (n + h / 30) % 12, a = S * Math.min(L, 1 - L);
  const f = (n: number) => Math.round(255 * (L - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return "#" + [f(0), f(8), f(4)].map((c) => c.toString(16).padStart(2, "0")).join("");
}

// Two bars to drag with a finger: the rainbow picks the color, the second makes it darker or lighter.
function Sliders({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const [hsl, setHsl] = useState(() => toHsl(value));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setHsl(toHsl(value));
    }
  }, [value]);
  const put = (h: number, s: number, l: number) => {
    setHsl([h, s, l]);
    const c = toHex(h, s, l);
    last.current = c;
    onChange(c);
  };
  const [h, s, l] = hsl;
  return (
    <div className="pc-sl">
      <label>
        <span>Color</span>
        <input
          type="range" min={0} max={360} step={1} value={Math.round(h)} aria-label="Color"
          className="pc-hue"
          onChange={(e) => put(Number(e.target.value), s < 25 ? 85 : s, l < 8 || l > 92 ? 50 : l)}
        />
      </label>
      <label>
        <span>Dark / light</span>
        <input
          type="range" min={0} max={100} step={1} value={Math.round(l)} aria-label="Dark or light"
          style={{ background: `linear-gradient(90deg,#000,${toHex(h, s, 50)},#fff)` }}
          onChange={(e) => put(h, s, Number(e.target.value))}
        />
      </label>
    </div>
  );
}

// Live picture of the top of the page with the colors being picked.
function Preview({ t, biz }: { t: Theme; biz: Info }) {
  const hls = biz.highlights.length ? biz.highlights : [{ title: "Work", cover: null }, { title: "Prices", cover: null }, { title: "Reviews", cover: null }];
  return (
    <div className="pc-card" style={{ background: t.page.length > 1 ? `linear-gradient(180deg,${t.page.join(",")})` : t.page[0] }}>
      <span className="pc-av">{biz.logo ? <img src={biz.logo} alt="" /> : biz.name.charAt(0).toUpperCase()}</span>
      <p className="pc-name" style={{ color: t.name }}>{biz.name}</p>
      {biz.category && <span className="pc-tag" style={{ color: t.icon }}>{biz.category}</span>}
      <p className="pc-bio" style={{ color: t.bio }}>{biz.bio || "Your bio shows here, in the color you pick."}</p>
      <span className="pc-chip" style={{ color: t.link }}>🔗 {biz.chip || "yourwebsite.com"}</span>
      <div className="pc-row">
        <span className="pc-btn" style={{ background: fill(t.button, 90), color: inkOn(t.button) }}>Contact</span>
        <span className="pc-ic" style={{ color: t.icon }}><Icon d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></span>
        <span className="pc-ic" style={{ color: t.icon }}><Icon d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></span>
        <span className="pc-ic" style={{ color: t.icon }}><Icon d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></span>
      </div>
      <div className="pc-hls">
        {hls.map((h, i) => (
          <span key={i} className="pc-hl" style={{ color: t.hl }}>
            <i>{h.cover && <img src={h.cover} alt="" />}</i>
            {h.title.length > 9 ? h.title.slice(0, 8) + "…" : h.title}
          </span>
        ))}
      </div>
    </div>
  );
}

function Part({ part, t, set, open, toggle }: { part: (typeof THEME_PARTS)[number]; t: Theme; set: (t: Theme) => void; open: boolean; toggle: () => void }) {
  const [slot, setSlot] = useState(0);
  const val = t[part.key];
  const colors = Array.isArray(val) ? val : [val];
  const cur = colors[Math.min(slot, colors.length - 1)];
  const put = (c: string) => {
    if (part.mix) {
      const next = [...colors];
      next[Math.min(slot, colors.length - 1)] = c;
      set({ ...t, preset: undefined, [part.key]: next });
    } else set({ ...t, preset: undefined, [part.key]: c });
  };
  const warn = !part.mix && hardToRead(t, part.key as "name" | "bio" | "hl" | "icon" | "link");
  return (
    <div className="pc-part">
      <button type="button" className="pc-head" onClick={toggle} aria-expanded={open}>
        {part.label}
        <span className="pc-dot" style={{ background: fill(colors) }} />
      </button>
      {open && (
        <div className="pc-body">
          {part.mix && (
            <div className="pc-slots">
              {colors.map((c, i) => (
                <button key={i} type="button" className={`pc-slot${i === slot ? " on" : ""}`} style={{ background: c }} onClick={() => setSlot(i)} aria-label={`Color ${i + 1}`}>
                  {colors.length > 1 && i === slot && (
                    <b
                      className="pc-slot-x"
                      role="button"
                      aria-label="Remove this color"
                      onClick={(e) => {
                        e.stopPropagation();
                        set({ ...t, preset: undefined, [part.key]: colors.filter((_, j) => j !== i) });
                        setSlot(0);
                      }}
                    >
                      ×
                    </b>
                  )}
                </button>
              ))}
              {colors.length < 3 && (
                <button
                  type="button"
                  className="pc-add"
                  onClick={() => {
                    set({ ...t, preset: undefined, [part.key]: [...colors, colors[colors.length - 1]] });
                    setSlot(colors.length);
                  }}
                >
                  + Mix another color
                </button>
              )}
            </div>
          )}
          <div className="pc-sw">
            {SWATCHES.map((c) => (
              <button key={c} type="button" className={c === cur ? "on" : undefined} style={{ background: c }} onClick={() => put(c)} aria-label={c} />
            ))}
          </div>
          <Sliders value={cur} onChange={put} />
          {warn && <p className="pc-warn">This color is hard to read here. Try a darker or lighter one.</p>}
        </div>
      )}
    </div>
  );
}

export default function ColorsEditor({ id, back, initial, biz }: { id: string; back: string; initial: Theme | null; biz: Info }) {
  const [t, setT] = useState<Theme>(initial || GOOZIO);
  const [open, setOpen] = useState<PartKey | "">("");
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();

  const save = (theme: Theme | null) =>
    start(async () => {
      setErr("");
      const r = await saveTheme(id, theme ?? { preset: "goozio" });
      if (r.error) return setErr(r.error);
      router.push(back);
      router.refresh();
    });

  return (
    <>
      <p className="muted" style={{ margin: "14px 0 0" }}><a href={back}>← Back to your page</a></p>
      <h1 style={{ margin: "6px 0 4px", fontSize: 26 }}>Page colors</h1>
      <p className="sub" style={{ margin: 0 }}>Pick a design, or choose a color for each part. Everyone who visits your page sees these colors.</p>
      <div className="pc-prev"><Preview t={t} biz={biz} /></div>

      <h2>Designs</h2>
      <div className="pc-presets">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className={`pc-pre${t.preset === p.id ? " on" : ""}`} onClick={() => setT({ ...p.t, preset: p.id })} aria-pressed={t.preset === p.id}>
            <span style={{ background: p.t.page.length > 1 ? `linear-gradient(180deg,${p.t.page.join(",")})` : p.t.page[0] }}>
              <b style={{ background: fill(p.t.button, 90) }} />
            </span>
            {p.label}
          </button>
        ))}
      </div>

      <h2>Choose each part</h2>
      <div className="pc-parts">
        {THEME_PARTS.map((part) => (
          <Part key={part.key} part={part} t={t} set={setT} open={open === part.key} toggle={() => setOpen(open === part.key ? "" : part.key)} />
        ))}
      </div>
      {err && <p className="err" role="alert">{err}</p>}

      <div className="pc-save">
        <button type="button" className="b ghost" disabled={busy} onClick={() => setT(GOOZIO)}>Reset</button>
        <button type="button" className="b" disabled={busy} onClick={() => save(t.preset === "goozio" ? null : t)}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </>
  );
}
