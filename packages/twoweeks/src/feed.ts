import { decodeEventLog, type Abi, type Address, type Hex, type Log, type PublicClient } from "viem";
import { MAX_LOG_RANGE } from "@aevum-kit/aevum";
import { ACTIONS, hiringPolicyAbi, twoWeeksAbi } from "./abi";
import type { Deployment } from "./deployments";
import { explainReason } from "./errors";
import { formatDuration, formatTusd8, shortAddress } from "./format";

export type Tone = "info" | "good" | "warn" | "bad";

export interface FeedItem {
  blockNumber: bigint;
  logIndex: number;
  txHash: Hex;
  address: Address;
  contract: "TwoWeeks" | "HiringPolicy";
  eventName: string;
  args: Record<string, unknown>;
  text: string;
  tone: Tone;
}

const twAbi: Abi = twoWeeksAbi;
const hpAbi: Abi = hiringPolicyAbi;

/** Inclusive [from, to] block ranges of at most `step` blocks (Aevum rejects more than 1000). */
export function chunkRanges(from: bigint, to: bigint, step: bigint = MAX_LOG_RANGE): Array<[bigint, bigint]> {
  if (step < 1n || step > MAX_LOG_RANGE) throw new Error(`step must be between 1 and ${MAX_LOG_RANGE}`);
  const out: Array<[bigint, bigint]> = [];
  for (let s = from; s <= to; s += step) {
    const e = s + step - 1n > to ? to : s + step - 1n;
    out.push([s, e]);
  }
  return out;
}

const big = (v: unknown): bigint => (typeof v === "bigint" ? v : typeof v === "number" ? BigInt(v) : 0n);
const str = (v: unknown): string => (typeof v === "string" ? v : String(v ?? ""));

const ACTION_TEXT: Record<string, string> = {
  Hire: "hire someone",
  GiveNotice: "give notice",
  Sweep: "move the policy's money out",
  Reclaim: "reclaim a worker's escrow",
  Unfreeze: "un-freeze itself",
  SetThreshold: "change its own strike limit",
  Revoke: "revoke the agent",
};

/** One plain-language line per event. */
export function describeEvent(eventName: string, a: Record<string, unknown>): { text: string; tone: Tone } {
  const id = `#${str(a.id ?? a.streamId)}`;
  switch (eventName) {
    case "StreamCreated":
      return {
        text: `Stream ${id} opened: ${formatTusd8(big(a.rate))} tUSD8/s to ${shortAddress(str(a.worker))}, ${formatDuration(big(a.notice))} notice, ${formatTusd8(big(a.deposit))} tUSD8 in escrow.`,
        tone: "good",
      };
    case "ToppedUp":
      return { text: `Stream ${id} topped up with ${formatTusd8(big(a.amount))} tUSD8.`, tone: "info" };
    case "NoticeGiven":
      return {
        text: `Notice given on stream ${id}: pay continues until ${new Date(Number(big(a.endsAt)) * 1000).toISOString()}; ${formatTusd8(big(a.refund))} tUSD8 above the final pay went back to the employer.`,
        tone: "warn",
      };
    case "Reclaimed":
      return { text: `The employer took back ${formatTusd8(big(a.amount))} tUSD8 of unneeded escrow from stream ${id}.`, tone: "info" };
    case "Withdrawn":
      return {
        text: `Stream ${id} paid out ${formatTusd8(big(a.toWorker))} tUSD8 to the worker and repaid ${formatTusd8(big(a.toPool))} tUSD8 to the pool.`,
        tone: "good",
      };
    case "Advanced":
      return {
        text: `The worker on stream ${id} drew ${formatTusd8(big(a.amount))} tUSD8 of notice pay early (fee ${formatTusd8(big(a.fee))}, received ${formatTusd8(big(a.net))}).`,
        tone: "good",
      };
    case "LiquidityDeposited":
      return { text: `The LP added ${formatTusd8(big(a.amount))} tUSD8 to the advance pool.`, tone: "info" };
    case "LiquidityWithdrawn":
      return { text: `The LP withdrew ${formatTusd8(big(a.amount))} tUSD8 from the advance pool.`, tone: "info" };
    case "Funded":
      return { text: `The owner funded the hiring policy with ${formatTusd8(big(a.amount))} tUSD8 (one signature).`, tone: "info" };
    case "Hired":
      return {
        text: `The agent hired ${shortAddress(str(a.worker))} on stream ${id} at ${formatTusd8(big(a.rate))} tUSD8/s with ${formatDuration(big(a.notice))} notice.`,
        tone: "good",
      };
    case "NoticeRequested":
      return { text: `${shortAddress(str(a.by))} gave notice on stream ${id} through the policy.`, tone: "warn" };
    case "Refused": {
      const action = ACTIONS[Number(big(a.action))] ?? "Hire";
      return {
        text: `Refused: the agent tried to ${ACTION_TEXT[action] ?? action}. ${explainReason(Number(big(a.reason)))}`,
        tone: "bad",
      };
    }
    case "AgentFrozen":
      return { text: `Agent frozen after ${str(a.refusals)} refused requests. It can't hire; existing streams keep paying.`, tone: "bad" };
    case "AgentUnfrozen":
      return { text: "The owner un-froze the agent.", tone: "info" };
    case "AgentRevoked":
      return { text: "The owner revoked the agent for good. Existing streams keep paying.", tone: "warn" };
    case "RefusalThresholdSet":
      return { text: `The owner set the strike limit to ${str(a.threshold)}.`, tone: "info" };
    case "Swept":
      return { text: `The owner moved ${formatTusd8(big(a.amount))} tUSD8 of unallocated money out of the policy.`, tone: "info" };
    case "EscrowReclaimed":
      return { text: `The owner reclaimed ${formatTusd8(big(a.amount))} tUSD8 of unneeded escrow from stream ${id}.`, tone: "info" };
    default:
      return { text: eventName, tone: "info" };
  }
}

function toRecord(args: unknown): Record<string, unknown> {
  return args && typeof args === "object" && !Array.isArray(args) ? (args as Record<string, unknown>) : {};
}

export function toFeedItem(log: Log, d: Pick<Deployment, "twoWeeks" | "hiringPolicy">): FeedItem | null {
  if (log.blockNumber === null || log.logIndex === null || log.transactionHash === null) return null;
  const isTw = log.address.toLowerCase() === d.twoWeeks.toLowerCase();
  const isHp = log.address.toLowerCase() === d.hiringPolicy.toLowerCase();
  if (!isTw && !isHp) return null;
  try {
    const ev = decodeEventLog({ abi: isTw ? twAbi : hpAbi, data: log.data, topics: log.topics });
    const eventName = ev.eventName ?? "";
    const args = toRecord(ev.args);
    const { text, tone } = describeEvent(eventName, args);
    return {
      blockNumber: log.blockNumber,
      logIndex: log.logIndex,
      txHash: log.transactionHash,
      address: log.address,
      contract: isTw ? "TwoWeeks" : "HiringPolicy",
      eventName,
      args,
      text,
      tone,
    };
  } catch {
    return null;
  }
}

/** Every TwoWeeks + HiringPolicy event in [fromBlock, toBlock], one getLogs per ≤1000-block chunk, in order. */
export async function getAuditFeed(
  client: PublicClient,
  d: Pick<Deployment, "twoWeeks" | "hiringPolicy">,
  fromBlock: bigint,
  toBlock?: bigint,
): Promise<FeedItem[]> {
  const end = toBlock ?? (await client.getBlockNumber());
  const items: FeedItem[] = [];
  for (const [a, b] of chunkRanges(fromBlock, end)) {
    const logs = await client.getLogs({ address: [d.twoWeeks, d.hiringPolicy], fromBlock: a, toBlock: b });
    for (const log of logs) {
      const item = toFeedItem(log, d);
      if (item) items.push(item);
    }
  }
  return items.sort((x, y) =>
    x.blockNumber === y.blockNumber ? x.logIndex - y.logIndex : x.blockNumber < y.blockNumber ? -1 : 1,
  );
}
