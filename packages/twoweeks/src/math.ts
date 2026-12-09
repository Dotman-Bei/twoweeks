import type { Address } from "viem";

/** TwoWeeks.Stream as viem returns it from getStream (uint64 fields are bigint). */
export interface StreamData {
  employer: Address;
  worker: Address;
  rate: bigint;
  deposit: bigint;
  collected: bigint;
  owed: bigint;
  start: bigint;
  notice: bigint;
  stopAt: bigint;
}

export interface StreamView {
  depletion: bigint;
  end: bigint;
  accrued: bigint;
  pending: bigint;
  toWorker: bigint;
  toPool: bigint;
  guaranteedEnd: bigint;
  guaranteedPay: bigint;
  advanceCapacity: bigint;
  reclaimable: bigint;
  noticeGiven: boolean;
  ended: boolean;
}

const min = (a: bigint, b: bigint): bigint => (a < b ? a : b);

export function depletionTime(s: StreamData): bigint {
  return s.start + s.deposit / s.rate;
}

export function endTime(s: StreamData): bigint {
  const d = depletionTime(s);
  return s.stopAt !== 0n && s.stopAt < d ? s.stopAt : d;
}

/** The contract's §3.1 time rules, evaluated at `nowSec` (chain time, seconds). */
export function streamView(s: StreamData, nowSec: bigint): StreamView {
  const now = nowSec < s.start ? s.start : nowSec;
  const depletion = depletionTime(s);
  const end = endTime(s);
  const accrued = s.rate * (min(now, end) - s.start);
  const pending = accrued > s.collected ? accrued - s.collected : 0n;
  const toPool = min(pending, s.owed);
  const toWorker = pending - toPool;
  const guaranteedEnd = s.stopAt !== 0n ? end : min(depletion, now + s.notice);
  const guaranteedPay = guaranteedEnd > now ? s.rate * (guaranteedEnd - now) : 0n;
  let advanceCapacity = guaranteedPay;
  if (s.owed > pending) {
    const shortfall = s.owed - pending;
    advanceCapacity = guaranteedPay > shortfall ? guaranteedPay - shortfall : 0n;
  }
  let reclaimable: bigint;
  if (s.stopAt === 0n && now < depletion) {
    const unaccrued = s.deposit - s.rate * (now - s.start);
    const reserve = s.rate * s.notice;
    reclaimable = unaccrued > reserve ? unaccrued - reserve : 0n;
  } else {
    reclaimable = s.deposit - s.rate * (end - s.start);
  }
  return {
    depletion,
    end,
    accrued,
    pending,
    toWorker,
    toPool,
    guaranteedEnd,
    guaranteedPay,
    advanceCapacity,
    reclaimable,
    noticeGiven: s.stopAt !== 0n,
    ended: now >= end,
  };
}

/** TwoWeeks.advanceFee: ceil(amount × feeBps / 10000). */
export function advanceFee(amount: bigint, feeBps: bigint | number): bigint {
  return (amount * BigInt(feeBps) + 9_999n) / 10_000n;
}

/** Capacity shrinks every second after notice, so advances leave 30 s of margin (spec §4.3 step 9). */
export const ADVANCE_MARGIN_SECONDS = 30n;

export function safeAdvanceAmount(capacity: bigint, rate: bigint, marginSec: bigint = ADVANCE_MARGIN_SECONDS): bigint {
  const cut = rate * marginSec;
  return capacity > cut ? capacity - cut : 0n;
}
