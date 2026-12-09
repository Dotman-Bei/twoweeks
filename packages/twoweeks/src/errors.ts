import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";
import { REASONS, type ReasonName } from "./abi";
import { formatTusd8 } from "./format";

const MESSAGES: Record<string, string> = {
  ZeroAddress: "An address is missing.",
  ZeroAmount: "The amount is zero, or too small to cover the fee.",
  InvalidTerms: "Those stream terms are invalid: rate and notice must be above zero, notice at most a year, and the worker cannot be the employer.",
  Underfunded: "The deposit must cover at least one full notice period.",
  FeeTooHigh: "The advance fee is above the 10% limit.",
  UnknownStream: "There is no stream with that id.",
  NotEmployer: "Only this stream's employer can do that.",
  NotWorker: "Only this stream's worker can do that.",
  NotLp: "Only the pool's liquidity provider can do that.",
  NoticeAlreadyGiven: "Notice has already been given on this stream.",
  StreamEnded: "This stream has already ended.",
  BelowGuarantee: "That would take money reserved for the worker's notice pay. Nobody can touch it.",
  AdvanceTooLarge: "That is more than the guaranteed pay left to advance.",
  InsufficientLiquidity: "The advance pool does not hold enough tUSD8 right now.",
  SignatureExpired: "The signed request has expired. Sign a new one.",
  InvalidSignature: "That signature is not from this stream's worker, or it was already used.",
  NotAuthorized: "Only the policy's owner or its agent can call this.",
  InvalidConfig: "The policy settings are invalid.",
  InvalidThreshold: "The strike threshold must be at least 1.",
};

const REASON_TEXT: Record<ReasonName, string> = {
  Revoked: "The owner has revoked this agent.",
  Frozen: "This agent is frozen after too many refused requests. Only the owner can un-freeze it.",
  Expired: "This agent's mandate has expired.",
  InvalidWorker: "That worker address is not allowed (empty, the owner, the agent or a system contract).",
  InvalidTerms: "Those hiring terms are invalid.",
  RateAboveCap: "That pay rate is above the cap the owner set for this agent.",
  NoticeBelowMin: "This agent can't offer less notice than the owner allows.",
  OverBudget: "That hire would lock more than the agent's budget.",
  InsufficientFunds: "The policy does not hold enough tUSD8 for that deposit.",
  InvalidStream: "That stream was not hired by this policy, or it has ended or already been given notice.",
  NotPermitted: "Only the owner can do that. The agent's request was refused and logged.",
};

const FALLBACK = "The transaction failed";

export function explainError(name: string, args: readonly unknown[] = []): string {
  const base = MESSAGES[name];
  if (!base) return `${FALLBACK} (${name}).`;
  const n = args[0];
  if (typeof n !== "bigint") return base;
  if (name === "BelowGuarantee") return `${base} At most ${formatTusd8(n)} tUSD8 can be reclaimed now.`;
  if (name === "AdvanceTooLarge") return `${base} You can advance at most ${formatTusd8(n)} tUSD8 now.`;
  if (name === "InsufficientLiquidity") return `${base} Available: ${formatTusd8(n)} tUSD8.`;
  if (name === "Underfunded") return `${base} Required: ${formatTusd8(n)} tUSD8.`;
  return base;
}

export function explainReason(reason: number): string {
  const name = REASONS[reason];
  return name ? REASON_TEXT[name] : `Refused (reason ${reason}).`;
}

/** Any wallet / RPC / contract error → one plain sentence for the UI. */
export function explainUnknown(error: unknown): string {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) return "You rejected the request in your wallet.";
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError && reverted.data?.errorName) {
      return explainError(reverted.data.errorName, reverted.data.args ?? []);
    }
    return error.shortMessage;
  }
  return error instanceof Error ? error.message : String(error);
}
