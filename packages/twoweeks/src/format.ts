import { formatUnits, parseUnits } from "viem";

const DECIMALS = 6;

/** 310000n → "0.31". `maxDecimals` truncates (never rounds up money). */
export function formatTusd8(units: bigint, maxDecimals = DECIMALS): string {
  const s = formatUnits(units, DECIMALS);
  if (maxDecimals >= DECIMALS) return s;
  const [whole, frac = ""] = s.split(".");
  const cut = frac.slice(0, maxDecimals).replace(/0+$/, "");
  return cut ? `${whole}.${cut}` : (whole ?? "0");
}

/** "0.001" → 1000n. */
export function parseTusd8(text: string): bigint {
  return parseUnits(text.trim(), DECIMALS);
}

/** 300 → "5m 0s", 45 → "45s", 3700 → "1h 1m", 1209600 → "14d 0h". */
export function formatDuration(seconds: bigint | number): string {
  let s = Math.max(0, Math.floor(Number(seconds)));
  if (s === 0) return "0s";
  const d = Math.floor(s / 86_400);
  s -= d * 86_400;
  const h = Math.floor(s / 3_600);
  s -= h * 3_600;
  const m = Math.floor(s / 60);
  s -= m * 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function shortAddress(a: string): string {
  return a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
}
