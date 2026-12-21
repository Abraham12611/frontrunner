import assetsJson from "./data/assets.json";
import gameJson from "./data/game.json";

export const G = gameJson;
export type Asset = { index: number; symbol: string; name: string; class: "major" | "meme"; feed: string; art: string; expo: number };
export const POOL: Asset[] = (assetsJson.assets as any[]).map((a) => ({
  index: a.index,
  symbol: a.symbol,
  name: a.name,
  class: a.class,
  feed: a.feed,
  expo: a.exponent,
  art: `/art/${a.symbol.toLowerCase()}.webp`,
}));

export type Leg = { slot: number; dir: number; lev: number; flags: number; basePx: bigint; baseVal: bigint };
export const F_CASHED = 1;
export const F_DEAD = 2;

/** Mirror of programs/frontrunner/src/logic.rs leg_value. BigInt truncating division = Rust i128 division. */
export function legValue(l: Leg, px: bigint): bigint {
  if ((l.flags & (F_CASHED | F_DEAD)) !== 0 || l.basePx <= 0n) return l.baseVal;
  const v = l.baseVal + (l.baseVal * BigInt(l.dir) * BigInt(l.lev) * (px - l.basePx)) / l.basePx;
  return v < 0n ? 0n : v;
}

export function portfolio(legs: Leg[], pxBySlot: (bigint | undefined)[], fees: bigint): bigint {
  let t = 0n;
  for (const l of legs) {
    const px = pxBySlot[l.slot];
    t += px === undefined ? l.baseVal : legValue(l, px);
  }
  return t - fees;
}

/** Percent change of a portfolio vs the 30,000 start, as a number. */
export function pct(p: bigint): number {
  return (Number(p - 30000n) / 30000) * 100;
}

export const STATUS = ["Open", "Ready", "Drafting", "Live", "Settled", "Finalized", "Paid", "Cancelled", "Refunded"] as const;

export function legsBudget(levs: number[]): number {
  return levs.reduce((a, b) => a + b, 0);
}

export function fmtPx(px: bigint | undefined, expo: number): string {
  if (px === undefined) return "…";
  const v = Number(px) * Math.pow(10, expo);
  if (v >= 1000) return "$" + v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (v >= 1) return "$" + v.toFixed(3);
  if (v >= 0.01) return "$" + v.toFixed(4);
  return "$" + v.toPrecision(3);
}

export const PERSONAS = [
  { name: "Degen Dave", art: "/art/dave.webp", line: "Three memes at 25x. Send it." },
  { name: "Whale Wendy", art: "/art/wendy.webp", line: "Majors only. Mostly long. Patient money." },
  { name: "The Sniper", art: "/art/sniper.webp", line: "One leg at 50x. Two at 12x." },
  { name: "The Hedger", art: "/art/hedger.webp", line: "Long and short the same class. Survive." },
];

export const MOVES = [
  { kind: 0, key: "CASH", label: "CASH OUT", icon: "/art/chest.webp", hint: "Freeze this leg's value" },
  { kind: 1, key: "FLIP", label: "FLIP", icon: "/art/flip.webp", hint: "Reverse direction at the current price" },
  { kind: 2, key: "BOOST", label: "BOOST", icon: "/art/rocket.webp", hint: "Double leverage (max 50x), once per match" },
  { kind: 3, key: "SWAP", label: "SWAP", icon: "/art/cards.webp", hint: "Move this leg to another board token" },
] as const;