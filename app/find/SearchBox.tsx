"use client";
import { useEffect, useState } from "react";

const NEAR = /\b(near\s*me|nearby|near\s*by|close\s*to\s*me|around\s*me|closest|nearest)\b/i;
const COOKIE = "av_loc";

function savedSpot() {
  const m = document.cookie.match(/(?:^|; )av_loc=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}
function saveSpot(lat: number, lng: number) {
  document.cookie = `${COOKIE}=${encodeURIComponent(`${lat.toFixed(4)},${lng.toFixed(4)}`)}; path=/; max-age=86400; samesite=lax`;
}
export function askSpot(): Promise<boolean> {
  return new Promise((done) => {
    if (!("geolocation" in navigator)) return done(false);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        saveSpot(p.coords.latitude, p.coords.longitude);
        done(true);
      },
      () => done(false),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

const reload = () => location.reload();

// The pop-up only shows while creating an account (ask). Everywhere else this stays
// hidden and just refreshes the saved spot when the phone already allows location.
// People who tapped Not now can turn it on in Settings.
export function LocationAsk({ onAllowed, ask = false }: { onAllowed: () => void; ask?: boolean }) {
  const [state, setState] = useState<"hidden" | "ask" | "waiting" | "off">("hidden");
  useEffect(() => {
    if (savedSpot()) return;
    if (!ask) {
      navigator.permissions
        ?.query({ name: "geolocation" as PermissionName })
        .then((s) => s.state === "granted" && askSpot().then((ok) => ok && onAllowed()))
        .catch(() => {});
      return;
    }
    let skipped = false;
    try {
      skipped = sessionStorage.getItem("av_loc_skip") === "1";
    } catch {}
    const perm = navigator.permissions?.query({ name: "geolocation" as PermissionName });
    if (!perm) return setState(skipped ? "hidden" : "ask");
    perm
      .then((s) => {
        if (s.state === "granted") askSpot().then((ok) => ok && onAllowed());
        else if (s.state === "denied") !skipped && setState("off");
        else if (!skipped) setState("ask");
      })
      .catch(() => !skipped && setState("ask"));
  }, [onAllowed, ask]);

  if (state === "hidden") return null;
  return (
    <div className="locask" role="dialog" aria-modal="true" aria-labelledby="locask-t">
      <div className="locask-box">
        <div className="locask-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.6" /></svg>
        </div>
        {state === "off" ? (
          <>
            <h2 id="locask-t">Location is off</h2>
            <p>Turn on Location in your phone settings to see shops and posts around you, and so people near you can see your posts.</p>
            <div className="btns">
              <button
                type="button"
                className="b"
                onClick={() => {
                  try {
                    sessionStorage.setItem("av_loc_skip", "1");
                  } catch {}
                  setState("hidden");
                }}
              >
                OK
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="locask-t">Allow Goozio to use your location</h2>
            <p>We use your location to show you shops and posts near you, and to show your business and its posts to people around you.</p>
            <div className="btns">
              <button
                type="button"
                className="b"
                disabled={state === "waiting"}
                onClick={async () => {
                  setState("waiting");
                  if (await askSpot()) onAllowed();
                  else setState("off");
                }}
              >
                {state === "waiting" ? "Waiting for your phone…" : "Allow location"}
              </button>
              <button
                type="button"
                className="b ghost"
                onClick={() => {
                  try {
                    sessionStorage.setItem("av_loc_skip", "1");
                  } catch {}
                  setState("hidden");
                }}
              >
                Not now
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// One search box: "braiding shop near me", "barber Fort Worth", "nails 20706".
// Recent searches, kept on this device: typed searches and businesses opened from results.
type Recent = { q: string } | { name: string; slug: string; pic?: string };
const RECENT = "gz_recent";
const keyOf = (r: Recent) => ("q" in r ? "q:" + r.q.toLowerCase() : "b:" + r.slug);
function readRecent(): Recent[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function writeRecent(list: Recent[]) {
  try {
    localStorage.setItem(RECENT, JSON.stringify(list.slice(0, 30)));
  } catch {}
}
function addRecent(r: Recent) {
  writeRecent([r, ...readRecent().filter((x) => keyOf(x) !== keyOf(r))]);
}

export default function SearchBox({ defaultValue }: { defaultValue: string }) {
  const [q, setQ] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [more, setMore] = useState(false);

  useEffect(() => {
    setRecent(readRecent());
    // Businesses opened from the results are remembered with their picture.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>("[data-recent-slug]");
      if (a) addRecent({ name: a.dataset.recentName || "", slug: a.dataset.recentSlug || "", pic: a.dataset.recentPic || undefined });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  function remove(r: Recent) {
    const next = readRecent().filter((x) => keyOf(x) !== keyOf(r));
    writeRecent(next);
    setRecent(next);
  }

  async function go(text: string) {
    addRecent({ q: text.trim() });
    const u = new URL("/find", location.href);
    if (text.trim()) u.searchParams.set("q", text.trim());
    if (NEAR.test(text) && !savedSpot()) {
      setBusy(true);
      if (!(await askSpot())) u.searchParams.set("loc", "off");
    }
    location.href = u.toString();
  }

  return (
    <>
      <LocationAsk onAllowed={reload} />
      <div className="findbar">
        <button
          type="button"
          className="findback"
          aria-label="Back"
          onClick={() => (history.length > 1 ? history.back() : (location.href = "/"))}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 5l-7 7 7 7" /></svg>
        </button>
        <form
          className="findbox"
          action="/find"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) go(q);
          }}
        >
          <svg className="findic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
          <input
            name="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search services"
            aria-label="Search services and accounts"
            enterKeyHint="search"
            autoFocus={!defaultValue}
          />
          <button type="submit" disabled={busy}>{busy ? "Locating…" : "Search"}</button>
        </form>
      </div>
      {!defaultValue && recent.length > 0 && (
        <ul className="recent">
          {(more ? recent : recent.slice(0, 8)).map((r) => (
            <li key={keyOf(r)}>
              <svg className="recent-ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M12 7v5l3 2" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
              {"q" in r ? (
                <button type="button" className="recent-t" onClick={() => { setQ(r.q); go(r.q); }}>{r.q}</button>
              ) : (
                <a className="recent-t" href={`/b/${r.slug}`}>
                  {r.pic ? <img src={r.pic} alt="" /> : null}
                  <span>{r.name}</span>
                </a>
              )}
              <button type="button" className="recent-x" aria-label="Remove" onClick={() => remove(r)}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </li>
          ))}
          {!more && recent.length > 8 && (
            <li className="recent-more"><button type="button" onClick={() => setMore(true)}>See more</button></li>
          )}
        </ul>
      )}
    </>
  );
}

// "Use my exact location" link under results that use a rough location.
export function ExactLink() {
  const [msg, setMsg] = useState("");
  return (
    <>
      <button
        type="button"
        className="lnk"
        onClick={async () => {
          setMsg("");
          if (await askSpot()) location.reload();
          else setMsg("Location is off. Turn on Location on your phone and allow it for this website, then try again.");
        }}
      >
        Use my exact location
      </button>
      {msg && <span className="muted"> {msg}</span>}
    </>
  );
}
