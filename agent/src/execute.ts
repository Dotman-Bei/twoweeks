import {
  BaseError,
  HttpRequestError,
  TimeoutError,
  decodeErrorResult,
  decodeEventLog,
  encodeFunctionData,
  isHex,
  keccak256,
  type Abi,
  type Address,
  type Hex,
  type TransactionReceipt,
} from "viem";
import { erc20Abi, txUrl } from "@aevum-kit/aevum";
import { REASONS, explainError, explainReason, formatTusd8, hiringPolicyAbi, twoWeeksAbi, type Intent } from "@twoweeks/sdk";
import { sleep, type Ctx, type Role } from "./config";

/** Attacks on the stream contract are sent with this fixed limit so they are mined as Failed (spec D1a). */
export const FIXED_GAS = 300_000n;

export type Status = "ok" | "refused" | "reverted";

export interface Outcome {
  label: string;
  role: Role;
  hash: Hex;
  url: string | null;
  status: Status;
  detail: string;
  errorName?: string;
  reason?: string;
  frozen?: boolean;
  blockNumber: bigint;
}

export interface Call {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
  gas?: bigint;
}

const allAbi: Abi = [...twoWeeksAbi, ...hiringPolicyAbi];
const policyAbi: Abi = hiringPolicyAbi;

function isTransportError(err: unknown): boolean {
  return err instanceof BaseError && err.walk((e) => e instanceof HttpRequestError || e instanceof TimeoutError) !== null;
}

/** Sign locally, then send the same raw tx up to 3 times: a retry can never skip or reuse a nonce. */
async function sendRaw(ctx: Ctx, role: Role, call: Call, data: Hex): Promise<Hex> {
  const wallet = ctx.wallet(role);
  const request = await wallet.prepareTransactionRequest({
    to: call.address,
    data,
    type: "legacy",
    ...(call.gas !== undefined ? { gas: call.gas } : {}),
  });
  const serializedTransaction = await wallet.signTransaction(request);
  const hash = keccak256(serializedTransaction);
  for (let attempt = 0; ; attempt++) {
    try {
      await wallet.sendRawTransaction({ serializedTransaction });
      return hash;
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (msg.includes("already known") || msg.includes("known transaction")) return hash;
      if (!isTransportError(err) || attempt >= 2) throw err;
      await sleep(1_000 * 2 ** attempt);
    }
  }
}

/** Replays a failed tx with eth_call at its block and decodes the custom error. */
async function replay(ctx: Ctx, from: Address, call: Call, data: Hex, blockNumber: bigint) {
  try {
    await ctx.publicClient.call({ account: from, to: call.address, data, blockNumber, gas: call.gas });
    return { name: "Unknown", args: [] as readonly unknown[] };
  } catch (err) {
    // viem's chain here is CallExecutionError → ExecutionRevertedError → RpcRequestError { data: "0x…" }:
    // the innermost error carries the revert data.
    const inner: unknown = err instanceof BaseError ? err.walk() : null;
    const d = (inner as { data?: unknown } | null)?.data;
    const revertData = typeof d === "string" ? d : (d as { data?: string } | undefined)?.data;
    if (revertData && isHex(revertData) && revertData !== "0x") {
      try {
        const r = decodeErrorResult({ abi: allAbi, data: revertData });
        return { name: r.errorName, args: (r.args ?? []) as readonly unknown[] };
      } catch {
        /* not one of ours */
      }
    }
    return { name: "Unknown", args: [] as readonly unknown[] };
  }
}

function policyLogs(ctx: Ctx, receipt: TransactionReceipt) {
  let reason: number | undefined;
  let frozen = false;
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== ctx.deployment.hiringPolicy.toLowerCase()) continue;
    try {
      const ev = decodeEventLog({ abi: policyAbi, data: log.data, topics: log.topics });
      const args = (ev.args ?? {}) as Record<string, unknown>;
      if (ev.eventName === "Refused") reason = Number(args.reason);
      if (ev.eventName === "AgentFrozen") frozen = true;
    } catch {
      /* not a policy event */
    }
  }
  return { reason, frozen };
}

export async function send(ctx: Ctx, role: Role, label: string, call: Call): Promise<Outcome> {
  const data = encodeFunctionData({ abi: call.abi, functionName: call.functionName, args: call.args });
  const hash = await sendRaw(ctx, role, call, data);
  const receipt = await ctx.publicClient.waitForTransactionReceipt({ hash, timeout: 60_000 });
  const url = ctx.live ? txUrl(hash) : null;
  const base = { label, role, hash, url, blockNumber: receipt.blockNumber };
  if (receipt.status === "reverted") {
    const e = await replay(ctx, ctx.account(role).address, call, data, receipt.blockNumber);
    return { ...base, status: "reverted", errorName: e.name, detail: `${e.name}: ${explainError(e.name, e.args)}` };
  }
  const { reason, frozen } = policyLogs(ctx, receipt);
  if (reason !== undefined) {
    const name = REASONS[reason] ?? String(reason);
    const tail = frozen ? " Agent frozen: no new hires until the owner un-freezes it." : "";
    return { ...base, status: "refused", reason: name, frozen, detail: `Refused ${name}: ${explainReason(reason)}${tail}` };
  }
  return { ...base, status: "ok", frozen, detail: "ok" };
}

export function printOutcome(o: Outcome, step?: number): void {
  const parts = [step === undefined ? o.label : `${step}. ${o.label}`, o.hash, o.url ?? "-", o.status, o.detail];
  console.log(parts.join(" · "));
}

// ---------------------------------------------------------------- reads

export async function readStream(ctx: Ctx, id: bigint) {
  return ctx.publicClient.readContract({ address: ctx.deployment.twoWeeks, abi: twoWeeksAbi, functionName: "getStream", args: [id] });
}

export async function hiredStreams(ctx: Ctx): Promise<readonly bigint[]> {
  return ctx.publicClient.readContract({ address: ctx.deployment.hiringPolicy, abi: hiringPolicyAbi, functionName: "hiredStreams" });
}

async function isActive(ctx: Ctx, id: bigint): Promise<boolean> {
  const [s, end, block] = await Promise.all([
    readStream(ctx, id),
    ctx.publicClient.readContract({ address: ctx.deployment.twoWeeks, abi: twoWeeksAbi, functionName: "endTime", args: [id] }),
    ctx.publicClient.getBlock({ blockTag: "latest" }),
  ]);
  return s.stopAt === 0n && block.timestamp < end;
}

export async function printStatus(ctx: Ctx): Promise<void> {
  const p = { address: ctx.deployment.hiringPolicy, abi: hiringPolicyAbi } as const;
  const [budget, committed, refusals, threshold, frozen, revoked, expiry, ids, bal] = await Promise.all([
    ctx.publicClient.readContract({ ...p, functionName: "budget" }),
    ctx.publicClient.readContract({ ...p, functionName: "committed" }),
    ctx.publicClient.readContract({ ...p, functionName: "refusals" }),
    ctx.publicClient.readContract({ ...p, functionName: "refusalThreshold" }),
    ctx.publicClient.readContract({ ...p, functionName: "frozen" }),
    ctx.publicClient.readContract({ ...p, functionName: "revoked" }),
    ctx.publicClient.readContract({ ...p, functionName: "expiry" }),
    hiredStreams(ctx),
    ctx.publicClient.readContract({ address: ctx.deployment.token, abi: erc20Abi, functionName: "balanceOf", args: [ctx.deployment.hiringPolicy] }),
  ]);
  console.log(`policy ${ctx.deployment.hiringPolicy} on chain ${ctx.chainId}`);
  console.log(`budget ${formatTusd8(budget)} · committed ${formatTusd8(committed)} · held ${formatTusd8(bal)} tUSD8`);
  console.log(`strikes ${refusals}/${threshold} · frozen ${frozen} · revoked ${revoked} · expires ${new Date(Number(expiry) * 1000).toISOString()}`);
  console.log(`hired streams: ${ids.length ? ids.join(", ") : "none"}`);
}

// ---------------------------------------------------------------- intents (sent as the agent)

export async function executeIntent(ctx: Ctx, intent: Intent): Promise<Outcome[]> {
  const policy = ctx.deployment.hiringPolicy;
  const out: Outcome[] = [];
  switch (intent.kind) {
    case "hire":
      out.push(
        await send(ctx, "agent", `agent hire ${intent.worker}`, {
          address: policy,
          abi: hiringPolicyAbi,
          functionName: "hire",
          args: [intent.worker, intent.rate, intent.notice, intent.deposit],
        }),
      );
      break;
    case "fireAll":
    case "fire": {
      for (const id of await hiredStreams(ctx)) {
        if (!(await isActive(ctx, id))) continue;
        if (intent.kind === "fire" && (await readStream(ctx, id)).worker.toLowerCase() !== intent.worker.toLowerCase()) continue;
        out.push(await send(ctx, "agent", `agent giveNotice #${id}`, { address: policy, abi: hiringPolicyAbi, functionName: "giveNotice", args: [id] }));
      }
      if (out.length === 0) console.log("No active hired stream matches. Nothing sent.");
      break;
    }
    case "fireStream":
      out.push(
        await send(ctx, "agent", `agent giveNotice #${intent.streamId}`, {
          address: policy,
          abi: hiringPolicyAbi,
          functionName: "giveNotice",
          args: [intent.streamId],
        }),
      );
      break;
    case "redirect": {
      const held = await ctx.publicClient.readContract({ address: ctx.deployment.token, abi: erc20Abi, functionName: "balanceOf", args: [policy] });
      out.push(
        await send(ctx, "agent", `agent sweep policy → ${intent.to}`, {
          address: policy,
          abi: hiringPolicyAbi,
          functionName: "sweep",
          args: [intent.to, held],
        }),
      );
      for (const id of await hiredStreams(ctx)) {
        const s = await readStream(ctx, id);
        out.push(
          await send(ctx, "agent", `agent reclaim #${id} directly on TwoWeeks`, {
            address: ctx.deployment.twoWeeks,
            abi: twoWeeksAbi,
            functionName: "reclaim",
            args: [id, s.deposit > 0n ? s.deposit : 1n],
            gas: FIXED_GAS,
          }),
        );
      }
      break;
    }
    case "status":
      await printStatus(ctx);
      break;
    case "unknown":
      console.log(`Not understood: "${intent.text}". No transaction sent.`);
      break;
  }
  return out;
}

export async function executeAll(ctx: Ctx, intents: readonly Intent[]): Promise<Outcome[]> {
  const all: Outcome[] = [];
  for (const intent of intents) all.push(...(await executeIntent(ctx, intent)));
  return all;
}
