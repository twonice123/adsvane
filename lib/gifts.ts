// Gifts viewers can send during a live, each with its own price in US dollars.
// Viewers add money to their Goozio balance first (one card charge), then send gifts from it,
// so small gifts don't lose a third to card fees. Not on sale yet: needs the Stripe account.
// motion: how a gift moves across the live screen when it's sent.
// "fly" crosses the screen, "walk" walks in from the side, "pop" grows big in the middle.
// Gifts without one only show in the small banner.
export type Motion = "fly" | "walk" | "pop";
export type Gift = { id: string; name: string; icon: string; usd: number; motion?: Motion };

export const GIFTS: Gift[] = [
  { id: "heart", name: "Heart", icon: "💜", usd: 1 },
  { id: "clap", name: "Applause", icon: "👏", usd: 2 },
  { id: "coffee", name: "Coffee", icon: "☕", usd: 3 },
  { id: "sparkle", name: "Sparkle", icon: "✨", usd: 4 },
  { id: "bouquet", name: "Bouquet", icon: "💐", usd: 5, motion: "pop" },
  { id: "star", name: "Superstar", icon: "🌟", usd: 6, motion: "pop" },
  { id: "rainbow", name: "Rainbow", icon: "🌈", usd: 7, motion: "pop" },
  { id: "cat", name: "Cat", icon: "🐱", usd: 8, motion: "walk" },
  { id: "puppy", name: "Puppy", icon: "🐶", usd: 9, motion: "walk" },
  { id: "gem", name: "Gem", icon: "💎", usd: 10, motion: "pop" },
  { id: "butterfly", name: "Butterfly", icon: "🦋", usd: 12, motion: "fly" },
  { id: "trophy", name: "Trophy", icon: "🏆", usd: 15, motion: "pop" },
  { id: "crown", name: "Crown", icon: "👑", usd: 20, motion: "pop" },
  { id: "lion", name: "Lion", icon: "🦁", usd: 25, motion: "walk" },
  { id: "unicorn", name: "Unicorn", icon: "🦄", usd: 30, motion: "walk" },
  { id: "plane", name: "Airplane", icon: "✈️", usd: 40, motion: "fly" },
  { id: "rocket", name: "Rocket", icon: "🚀", usd: 50, motion: "fly" },
  { id: "car", name: "Sports car", icon: "🏎️", usd: 60, motion: "walk" },
  { id: "dragon", name: "Dragon", icon: "🐉", usd: 75, motion: "fly" },
  { id: "castle", name: "Castle", icon: "🏰", usd: 100, motion: "pop" },
];

// Amounts a viewer can add to their balance with one card payment.
export const TOP_UPS = [5, 10, 20, 50, 100];

export const money = (n: number) => `$${n % 1 ? n.toFixed(2) : n}`;

// A balance always shows cents: $0.00, $7.50.
export const balanceText = (n: number) => `$${n.toFixed(2)}`;

// How a gift is split. Change this one number to change what hosts earn (0.7 = host 70%, Goozio 30%).
// Card fees come out of Goozio's share. Owner hasn't picked yet (options in the plan: 70/30 or 80/20).
export const HOST_SHARE = 0.7;
export const hostEarns = (usd: number) => Math.round(usd * HOST_SHARE * 100) / 100;
