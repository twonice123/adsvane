import { NextResponse } from "next/server";
import { STATES } from "@/lib/data";

// Address and city suggestions while someone types. Uses the free Photon
// service (OpenStreetMap data), limited to the United States.
const PHOTON = process.env.PLACES_URL || "https://photon.komoot.io/api/";
const STATE_ABBR: Record<string, string> = Object.fromEntries(Object.entries(STATES).map(([abbr, name]) => [name.toLowerCase(), abbr]));

export type Place = { label: string; street: string | null; city: string | null; state: string | null; zip: string | null; kind: "address" | "street" | "city" | "zip" | "place"; lat?: number; lng?: number; country?: string | null };

type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties: {
    countrycode?: string;
    type?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    town?: string;
    village?: string;
    district?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
};

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const raw = params.get("q")?.trim().slice(0, 120) || "";
  if (params.get("world") === "1") return world(raw, req);
  // The map service doesn't know suite or apartment numbers: look up without them, then add them back.
  const unitRe = /[,\s]+(?:(?:suite|ste|apt|apartment|unit|bldg|building|fl|floor)\b\.?|#)\s*[\w-]+/i;
  const unit = raw.match(unitRe)?.[0].replace(/^[,\s]+/, "") || "";
  const q = raw.replace(unitRe, "").replace(/,\s*(usa|us|united states)\s*$/i, "").trim();
  if (q.length < 3) return NextResponse.json([]);
  // Prefer places near the visitor (Vercel tells us their rough location).
  const lat = Number(req.headers.get("x-vercel-ip-latitude"));
  const lon = Number(req.headers.get("x-vercel-ip-longitude"));
  const near = lat && lon ? `&lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=9&location_bias_scale=0.3` : "";
  const ask = async (text: string) => {
    const url = `${PHOTON}?q=${encodeURIComponent(text)}&limit=10&lang=en&bbox=-171,18,-66,72${near}`;
    const res = await fetch(url, { headers: { "User-Agent": "Goozio/1.0 (local business directory)" }, next: { revalidate: 86400 } });
    return res.ok ? ((await res.json()) as { features?: Feature[] }) : { features: [] };
  };
  try {
    let data = await ask(q);
    // A full address with ZIP sometimes finds nothing; try again without the ZIP.
    if (!data.features?.length && /\d{5}(-\d{4})?$/.test(q)) data = await ask(q.replace(/\s*\d{5}(-\d{4})?$/, ""));
    const seen = new Set<string>();
    const out: Place[] = [];
    for (const f of data.features || []) {
      const p = f.properties;
      if (p.countrycode && p.countrycode.toUpperCase() !== "US") continue;
      const state = p.state ? STATE_ABBR[p.state.toLowerCase()] || (p.state.length === 2 ? p.state.toUpperCase() : null) : null;
      if (!state) continue;
      const city = p.city || p.town || p.village || p.district || (p.type === "city" ? p.name : null) || null;
      const base = p.street ? [p.housenumber, p.street].filter(Boolean).join(" ") : p.type === "street" ? p.name || null : null;
      // The map may know the street but not the house number: keep the number they typed.
      const typedNo = !p.housenumber && base ? q.match(/^\s*(\d+[A-Za-z]?)\s+\S/)?.[1] : null;
      const withNo = typedNo ? `${typedNo} ${base}` : base;
      const street = withNo && unit && (p.housenumber || typedNo) ? `${withNo} ${unit}` : withNo;
      const zip = p.postcode ? p.postcode.slice(0, 5) : null;
      const kind: Place["kind"] = (p.housenumber || typedNo) && street ? "address" : street ? "street" : p.type === "city" || (!street && city) ? "city" : zip ? "zip" : "place";
      const place = kind === "place" && p.name ? p.name : null;
      const label = [place, street, city || p.county, [state, zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      if (!label || seen.has(label)) continue;
      seen.add(label);
      out.push({ label, street, city: city || null, state, zip, kind });
      if (out.length >= 6) break;
    }
    return NextResponse.json(out, { headers: { "Cache-Control": "private, max-age=600" } });
  } catch {
    return NextResponse.json([]);
  }
}

// Anywhere in the world: any country, any kind of place. Each suggestion carries its map point.
async function world(q: string, req: Request) {
  if (q.length < 3) return NextResponse.json([]);
  const lat = Number(req.headers.get("x-vercel-ip-latitude"));
  const lon = Number(req.headers.get("x-vercel-ip-longitude"));
  const near = lat && lon ? `&lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&location_bias_scale=0.2` : "";
  try {
    const res = await fetch(`${PHOTON}?q=${encodeURIComponent(q)}&limit=8&lang=en${near}`, {
      headers: { "User-Agent": "Goozio/1.0 (local business directory)" },
      next: { revalidate: 86400 },
    });
    const data = res.ok ? ((await res.json()) as { features?: Feature[] }) : { features: [] };
    const seen = new Set<string>();
    const out: Place[] = [];
    for (const f of data.features || []) {
      const p = f.properties;
      const c = f.geometry?.coordinates;
      const city = p.city || p.town || p.village || p.district || (p.type === "city" ? p.name : null) || null;
      const street = p.street ? [p.housenumber, p.street].filter(Boolean).join(" ") : null;
      const cc = p.countrycode ? p.countrycode.toUpperCase() : null;
      const us = cc === "US" && p.state ? STATE_ABBR[p.state.toLowerCase()] : null;
      const state = us || p.state || null;
      const place = !street && p.name && p.name !== city ? p.name : null;
      const label = [place, street, city || p.county, [us || p.state, p.postcode].filter(Boolean).join(" "), p.country].filter(Boolean).join(", ");
      if (!label || seen.has(label)) continue;
      seen.add(label);
      out.push({
        label,
        street,
        city,
        state,
        zip: p.postcode || null,
        kind: street ? "address" : city ? "city" : "place",
        lat: c ? c[1] : undefined,
        lng: c ? c[0] : undefined,
        country: cc,
      });
      if (out.length >= 6) break;
    }
    return NextResponse.json(out, { headers: { "Cache-Control": "private, max-age=600" } });
  } catch {
    return NextResponse.json([]);
  }
}
