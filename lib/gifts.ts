// Gifts viewers can send during a live, paid with coins. Goozio's own names and art (emoji for now).
// Coins aren't on sale yet: buying needs the Stripe account. Prices are in coins.
export type Gift = { id: string; name: string; icon: string; coins: number };

export const GIFTS: Gift[] = [
  { id: "heart", name: "Heart", icon: "💜", coins: 1 },
  { id: "clap", name: "Applause", icon: "👏", coins: 5 },
  { id: "coffee", name: "Coffee", icon: "☕", coins: 10 },
  { id: "sparkle", name: "Sparkle", icon: "✨", coins: 25 },
  { id: "bouquet", name: "Bouquet", icon: "💐", coins: 50 },
  { id: "star", name: "Superstar", icon: "🌟", coins: 99 },
  { id: "rainbow", name: "Rainbow", icon: "🌈", coins: 199 },
  { id: "diamond", name: "Gem", icon: "💎", coins: 299 },
  { id: "trophy", name: "Trophy", icon: "🏆", coins: 499 },
  { id: "crown", name: "Crown", icon: "👑", coins: 999 },
  { id: "rocket", name: "Rocket", icon: "🚀", coins: 1999 },
  { id: "castle", name: "Castle", icon: "🏰", coins: 4999 },
];

// Coin packs (price in US dollars). Smallest pack is about $5 so card fees don't eat it.
export const PACKS = [
  { coins: 350, usd: 4.99 },
  { coins: 700, usd: 9.99 },
  { coins: 1400, usd: 19.99 },
  { coins: 3500, usd: 49.99 },
  { coins: 7000, usd: 99.99 },
];
