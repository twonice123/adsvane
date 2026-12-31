// Gifts viewers can send during a live. Each gift costs coins; viewers buy coins in packs
// (one card charge, see COIN_PACKS) and send gifts from their coin balance, so small gifts
// don't lose a third to card fees. Not on sale yet: needs the Stripe account.
// 100 coins = $1 (COIN_USD).
// motion: how a gift moves across the live screen when it's sent.
// "fly" crosses the screen, "walk" walks in from the side, "pop" grows big in the middle.
// Gifts without one only show in the small banner.
export type Motion = "fly" | "walk" | "pop";
// fx: a full special effect (app/live/GiftFx.tsx) instead of a simple motion.
// drive: the car races across with a vroom. spray: bills spray onto the host.
// mansion: the doors open onto the living room. bouquet: the bouquet opens to a big heart.
export type Fx = "drive" | "spray" | "mansion" | "bouquet";
export type Gift = { id: string; name: string; icon: string; coins: number; motion?: Motion; fx?: Fx; img?: string }
// img: our own drawing in /public/gifts, used instead of the emoji.;

export const GIFTS: Gift[] = [
  { id: "thumbs", name: "Thumbs up", icon: "👍", coins: 10 },
  { id: "rose", name: "Rose", icon: "🌹", coins: 50 },
  { id: "heart", name: "Heart", icon: "💜", coins: 100 },
  { id: "clap", name: "Applause", icon: "👏", coins: 200 },
  { id: "coffee", name: "Coffee", icon: "☕", coins: 300 },
  { id: "sparkle", name: "Sparkle", icon: "✨", coins: 400 },
  { id: "bouquet", name: "Bouquet", icon: "💐", img: "/gifts/roses.webp", coins: 500, fx: "bouquet" },
  { id: "star", name: "Superstar", icon: "🌟", coins: 600, motion: "pop" },
  { id: "rainbow", name: "Rainbow", icon: "🌈", coins: 700, motion: "pop" },
  { id: "cat", name: "Cat", icon: "🐱", coins: 800, motion: "walk" },
  { id: "puppy", name: "Puppy", icon: "🐶", coins: 900, motion: "walk" },
  { id: "money", name: "Money bouquet", icon: "💰", img: "/gifts/money-bouquet.webp", coins: 1000, fx: "spray" },
  { id: "gem", name: "Gem", icon: "💎", coins: 1000, motion: "pop" },
  { id: "butterfly", name: "Butterfly", icon: "🦋", coins: 1200, motion: "fly" },
  { id: "trophy", name: "Trophy", icon: "🏆", coins: 1500, motion: "pop" },
  { id: "crown", name: "Crown", icon: "👑", coins: 2000, motion: "pop" },
  { id: "watch", name: "Luxury watch", icon: "⌚", coins: 2200, motion: "pop" },
  { id: "lion", name: "Lion", icon: "🦁", coins: 2500, motion: "walk" },
  { id: "unicorn", name: "Unicorn", icon: "🦄", coins: 3000, motion: "walk" },
  { id: "plane", name: "Airplane", icon: "✈️", coins: 4000, motion: "fly" },
  { id: "rocket", name: "Rocket", icon: "🚀", coins: 5000, motion: "fly" },
  { id: "car", name: "Sports car", icon: "🏎️", img: "/gifts/sportscar.webp", coins: 6000, fx: "drive" },
  { id: "supercar", name: "Supercar", icon: "🚗", img: "/gifts/supercar.webp", coins: 8000, fx: "drive" },
  { id: "dragon", name: "Dragon", icon: "🐉", coins: 7500, motion: "fly" },
  { id: "castle", name: "Castle", icon: "🏰", coins: 10000, motion: "pop" },
  { id: "yacht", name: "Yacht", icon: "🛥️", coins: 15000, motion: "walk" },
  { id: "mansion", name: "Mansion", icon: "🏠", img: "/gifts/mansion.webp", coins: 20000, fx: "mansion" },
];

// What one coin is worth in US dollars.
export const COIN_USD = 0.01;

// Coin packs a viewer can buy with one card payment. "Custom" lets them type a bigger amount.
// Each pack has its own price, so a pack can cost a little less than 100 coins = $1.
export const PACKS: { coins: number; usd: number }[] = [
  { coins: 100, usd: 1 },
  { coins: 500, usd: 5 },
  { coins: 1000, usd: 10 },
  { coins: 2000, usd: 20 },
  { coins: 5000, usd: 50 },
  { coins: 10000, usd: 99 },
];
export const COIN_PACKS = PACKS.map((p) => p.coins);
export const packPrice = (coins: number) => PACKS.find((p) => p.coins === coins)?.usd ?? usd(coins);
export const CUSTOM_MAX = 100000;

export const usd = (coins: number) => coins * COIN_USD;
export const money = (n: number) => `$${n.toFixed(2)}`;
export const coinText = (n: number) => n.toLocaleString("en-US");

// The smallest pack that covers what's missing for a gift (the pack we highlight).
export const packFor = (need: number) => COIN_PACKS.find((p) => p >= need) ?? COIN_PACKS[COIN_PACKS.length - 1];

// How a gift is split. Change this one number to change what hosts earn (0.7 = host 70%, Goozio 30%).
// Card fees come out of Goozio's share.
export const HOST_SHARE = 0.7;
export const hostEarns = (coins: number) => Math.round(usd(coins) * HOST_SHARE * 100) / 100;
