// Gifts viewers can send during a live, each with its own price in US dollars.
// Viewers add money to their Goozio balance first (one card charge), then send gifts from it,
// so small gifts don't lose a third to card fees. Not on sale yet: needs the Stripe account.
export type Gift = { id: string; name: string; icon: string; usd: number };

export const GIFTS: Gift[] = [
  { id: "heart", name: "Heart", icon: "💜", usd: 1 },
  { id: "clap", name: "Applause", icon: "👏", usd: 2 },
  { id: "coffee", name: "Coffee", icon: "☕", usd: 3 },
  { id: "sparkle", name: "Sparkle", icon: "✨", usd: 4 },
  { id: "bouquet", name: "Bouquet", icon: "💐", usd: 5 },
  { id: "star", name: "Superstar", icon: "🌟", usd: 6 },
  { id: "rainbow", name: "Rainbow", icon: "🌈", usd: 7 },
  { id: "gem", name: "Gem", icon: "💎", usd: 10 },
  { id: "trophy", name: "Trophy", icon: "🏆", usd: 15 },
  { id: "crown", name: "Crown", icon: "👑", usd: 20 },
  { id: "rocket", name: "Rocket", icon: "🚀", usd: 50 },
  { id: "castle", name: "Castle", icon: "🏰", usd: 100 },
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
