// Round colored icons for each kind of business, like the home screen tiles.
// Used by the sign up "What do you do?" step.
export const catIcon = (d: string) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
);

const P = {
  hair: '<path d="M7 21c0-6 2-9 2-13a3 3 0 0 1 6 0c0 4 2 7 2 13"/><path d="M10 12h4M10 16h4"/>',
  comb: '<path d="M4 9h16v3H4z"/><path d="M6 12v6M9 12v6M12 12v6M15 12v6M18 12v6"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5 20 18M8.5 16.5 20 6"/>',
  drop: '<path d="M12 3c3 4 4 7 4 10a4 4 0 0 1-8 0c0-3 1-6 4-10z"/><path d="M10 14h4"/>',
  spa: '<path d="M12 20c-4 0-8-3-8-8 3 0 6 2 8 5 2-3 5-5 8-5 0 5-4 8-8 8z"/><path d="M12 17c-2-3-2-7 0-11 2 4 2 8 0 11z"/>',
  fork: '<path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5M17 3c-2 2-2 6 0 8v10"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 8H6.5"/>',
  truck: '<path d="M2 7h11v9H2zM13 10h4l4 3v3h-8z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  tree: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3z"/><path d="M12 17v4"/>',
  clean: '<path d="M14 3v6M10 9h8l1 12H9z"/><path d="M4 14l2 1M4 18h2M5 10l1.5 1"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 6h2"/><path d="m11 11 3 2-3 2z"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="m15.5 10 6-3v10l-6-3z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  brush: '<path d="M18 3 9 12l3 3 9-9z"/><path d="M9 12c-3 0-5 2-5 5 0 1-1 2-2 2 2 2 6 2 8 0 1.5-1.5 2-3 2-4"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/><path d="M6 6 5 4M12 5V3M18 6l1-2"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
  dumbbell: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  party: '<path d="M4 20 9 7l8 8z"/><path d="M14 4l1 2M19 5l-2 1M20 10h-2M12 8c1-2 3-3 5-3"/>',
  pot: '<path d="M4 10h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/><path d="M2 10h20M9 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4"/>',
  cake: '<path d="M4 21h16v-8H4z"/><path d="M4 16c2 1.5 4 1.5 5 0 1 1.5 3 1.5 4 0 1 1.5 3 1.5 4 0 1 1.5 2 1.5 3 0"/><path d="M12 13V9M12 5.5c1 1 1 2 0 2.5-1-.5-1-1.5 0-2.5z"/>',
  pipe: '<path d="M4 6h8v5h6v4h-4v-2H8V9H4z"/><path d="M18 18c0 1.5-1 2.5-2 2.5s-2-1-2-2.5 2-3.5 2-3.5 2 2 2 3.5z"/>',
  bolt: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>',
  hammer: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7 3 15l3 3 8-8"/>',
  grass: '<path d="M3 20h18"/><path d="M6 20c0-4-2-6-2-9M10 20c0-5 1-8 2-11M14 20c0-5-1-8-2-11M18 20c0-4 2-6 2-9"/>',
  roller: '<rect x="4" y="3" width="14" height="5" rx="1.5"/><path d="M18 5.5h2V11h-8v3"/><rect x="10.5" y="14" width="3" height="7" rx="1"/>',
  roof: '<path d="M2 12 12 4l10 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-6 3-6s2 3-1 6M14 12c4 0 6 1 6 3s-3 2-6-1M12 14c0 4-1 6-3 6s-2-3 1-6M10 12c-4 0-6-1-6-3s3-2 6 1"/>',
  medical: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  chart: '<path d="M4 19V9M10 19V5M16 19v-7M3 19h18"/>',
  house: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M12 13v4M10 15h4"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 16h0"/>',
  book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>',
  baby: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/><path d="M10.5 8h0M13.5 8h0"/>',
  paw: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="15.5" cy="7" r="1.8"/><circle cx="18" cy="11" r="1.8"/><path d="M8 18c0-3 2-5 4.5-5S17 15 17 18c0 2-2 2.5-4.5 2.5S8 20 8 18z"/>',
  shirt: '<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c0 2-1.5 3-4 3S8 5 8 3z"/>',
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};

export const CAT_TILES: Record<string, { icon: string; color: string }> = {
  "Content creator": { icon: P.phone, color: "#d6249f" },
  Videographer: { icon: P.video, color: "#e53935" },
  Photographer: { icon: P.camera, color: "#5c6bc0" },
  "Hair braiding": { icon: P.hair, color: "#d10869" },
  "Hair salon": { icon: P.comb, color: "#c2185b" },
  Barber: { icon: P.scissors, color: "#3897f0" },
  "Nail salon": { icon: P.drop, color: "#fd8d32" },
  "Makeup artist": { icon: P.brush, color: "#ec407a" },
  "Lashes & brows": { icon: P.eye, color: "#ab47bc" },
  "Beauty & spa": { icon: P.spa, color: "#26a69a" },
  "Tattoo & piercing": { icon: P.pen, color: "#37474f" },
  "Fitness trainer": { icon: P.dumbbell, color: "#ef6c00" },
  "DJ & music": { icon: P.music, color: "#7e57c2" },
  "Event planner": { icon: P.party, color: "#f06292" },
  Restaurant: { icon: P.fork, color: "#70c050" },
  Catering: { icon: P.pot, color: "#8d6e63" },
  "Bakery & cakes": { icon: P.cake, color: "#ff7043" },
  "Grocery & market": { icon: P.cart, color: "#2e7d32" },
  Cleaning: { icon: P.clean, color: "#26a7de" },
  "Moving & hauling": { icon: P.truck, color: "#0f9d9a" },
  Plumber: { icon: P.pipe, color: "#1e88e5" },
  Electrician: { icon: P.bolt, color: "#f4b400" },
  Handyman: { icon: P.hammer, color: "#6d4c41" },
  "Auto repair": { icon: P.wrench, color: "#e8a317" },
  "Lawn care": { icon: P.grass, color: "#43a047" },
  "Tree service": { icon: P.tree, color: "#2e8b57" },
  Painting: { icon: P.roller, color: "#00acc1" },
  Roofing: { icon: P.roof, color: "#795548" },
  "Heating & AC": { icon: P.fan, color: "#039be5" },
  Medical: { icon: P.medical, color: "#e53935" },
  Marketing: { icon: P.chart, color: "#8e44ad" },
  "Real estate": { icon: P.house, color: "#3949ab" },
  "Tax & accounting": { icon: P.calc, color: "#546e7a" },
  Tutoring: { icon: P.book, color: "#00897b" },
  "Child care": { icon: P.baby, color: "#ffa726" },
  "Pet care": { icon: P.paw, color: "#a1887f" },
  "Tailor & fashion": { icon: P.shirt, color: "#5e35b1" },
  Other: { icon: P.dots, color: "#757575" },
};

// The order shown on the sign up screen (creators first, "Other" last).
export const CAT_ORDER = Object.keys(CAT_TILES);

// Business types people typed themselves ("Other" → type it). Each gets a round icon
// with its first letter and a color picked from its name.
const NEW_COLORS = ["#6a1b9a", "#00897b", "#f4511e", "#3949ab", "#c2185b", "#7cb342", "#0288d1", "#ef6c00", "#5d4037", "#d81b60"];
export function newTypeColor(name: string) {
  let h = 0;
  for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return NEW_COLORS[h % NEW_COLORS.length];
}
export const letterIcon = (name: string) => (
  <span aria-hidden="true" style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{name.trim().slice(0, 1).toUpperCase()}</span>
);
