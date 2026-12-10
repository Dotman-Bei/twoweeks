import type { Address } from "viem";
import type { ReasonName } from "./abi";

export interface PolicySnapshot {
  owner: Address;
  agent: Address;
  policy: Address;
  twoWeeks: Address;
  budget: bigint;
  committed: bigint;
  maxRate: bigint;
  minNotice: bigint;
  expiry: bigint;
  frozen: boolean;
  revoked: boolean;
  balance: bigint;
}

const MAX_NOTICE = 365n * 24n * 3600n;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** HiringPolicy.hire's check order (spec §3.3): the first failing check is the refusal reason. */
export function predictHire(p: PolicySnapshot, worker: Address, rate: bigint, notice: bigint, deposit: bigint, now: bigint): ReasonName | "ok" {
  if (p.revoked) return "Revoked";
  if (p.frozen) return "Frozen";
  if (now >= p.expiry) return "Expired";
  const zero = "0x0000000000000000000000000000000000000000";
  if ([zero, p.owner, p.agent, p.policy, p.twoWeeks].some((a) => same(a, worker))) return "InvalidWorker";
  if (rate === 0n || notice === 0n || notice > MAX_NOTICE) return "InvalidTerms";
  if (rate > p.maxRate) return "RateAboveCap";
  if (notice < p.minNotice) return "NoticeBelowMin";
  if (deposit < rate * notice) return "InvalidTerms";
  if (deposit > p.budget - p.committed) return "OverBudget";
  if (p.balance < deposit) return "InsufficientFunds";
  return "ok";
}
