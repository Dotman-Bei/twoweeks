import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createWalletClient, encodeFunctionData, http, isHex, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { isAnvilAccount } from "@aevum-kit/aevum";
import { explainUnknown, twoWeeksAbi } from "@twoweeks/sdk";
import { connect } from "./config";
import { DailyLimit, parseRelayRequest, type RelayRequest } from "./relay-rules";

/** anvil account 5: the relayer's key on the fork / local anvil only. */
const ANVIL_RELAYER_KEY: Hex = "0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba";
const MAX_BODY = 10_000;
const PER_MINUTE = 10;

class TooLarge extends Error {}

function relayerKey(live: boolean): Hex {
  if (!live) return ANVIL_RELAYER_KEY;
  const v = process.env.RELAYER_PRIVATE_KEY?.trim();
  if (!v) throw new Error("Missing RELAYER_PRIVATE_KEY in agent/.env (needed on Aevum testnet).");
  const key = v.startsWith("0x") ? v : `0x${v}`;
  if (!isHex(key) || key.length !== 66) throw new Error("RELAYER_PRIVATE_KEY must be a 32-byte hex private key.");
  if (isAnvilAccount(privateKeyToAccount(key).address)) throw new Error("RELAYER_PRIVATE_KEY is a public anvil key. Refused on Aevum.");
  return key;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size <= MAX_BODY) chunks.push(c);
    });
    req.on("end", () => (size > MAX_BODY ? reject(new TooLarge("Body is over 10 kB.")) : resolve(Buffer.concat(chunks).toString("utf8"))));
    req.on("error", reject);
  });
}

function reply(res: ServerResponse, status: number, body: Record<string, unknown>): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

const hits = new Map<string, number[]>();
function allowIp(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  const ok = recent.length < PER_MINUTE;
  if (ok) recent.push(now);
  hits.set(ip, recent);
  return ok;
}

/** One send at a time, so two requests never pick the same nonce. */
let tail: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const run = tail.then(job, job);
  tail = run.catch(() => undefined);
  return run;
}

async function main(): Promise<void> {
  const ctx = await connect([]); // chain, RPC and deployment only: the relayer holds no role key
  const relayer = privateKeyToAccount(relayerKey(ctx.live));
  const wallet = createWalletClient({ account: relayer, chain: ctx.chain, transport: http(ctx.rpcUrl, { retryCount: 0 }) });
  const twoWeeks = ctx.deployment.twoWeeks;
  const daily = new DailyLimit(Number(process.env.RELAYER_DAILY_TX_LIMIT ?? 500));

  /** Reverts (with the decoded custom error) before anything is signed. */
  async function simulate(r: RelayRequest): Promise<void> {
    if (r.kind === "withdraw") {
      await ctx.publicClient.simulateContract({ address: twoWeeks, abi: twoWeeksAbi, functionName: "withdraw", args: [r.streamId], account: relayer });
    } else {
      await ctx.publicClient.simulateContract({
        address: twoWeeks,
        abi: twoWeeksAbi,
        functionName: "advanceWithSig",
        args: [r.streamId, r.amount, r.deadline, r.v, r.r, r.s],
        account: relayer,
      });
    }
  }

  function encode(r: RelayRequest): Hex {
    return r.kind === "withdraw"
      ? encodeFunctionData({ abi: twoWeeksAbi, functionName: "withdraw", args: [r.streamId] })
      : encodeFunctionData({ abi: twoWeeksAbi, functionName: "advanceWithSig", args: [r.streamId, r.amount, r.deadline, r.v, r.r, r.s] });
  }

  async function sendLegacy(data: Hex): Promise<Hex> {
    const request = await wallet.prepareTransactionRequest({ to: twoWeeks, data, type: "legacy" });
    const serializedTransaction = await wallet.signTransaction(request);
    return wallet.sendRawTransaction({ serializedTransaction });
  }

  const server = createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    if (req.method === "OPTIONS") return void res.writeHead(204).end();
    if (req.method !== "POST" || req.url !== "/relay") return reply(res, 404, { error: "Only POST /relay is served." });
    if (!allowIp(req.socket.remoteAddress ?? "?")) return reply(res, 429, { error: "Too many requests: 10 a minute." });
    let r: RelayRequest;
    try {
      r = parseRelayRequest(JSON.parse(await readBody(req)));
    } catch (e) {
      return reply(res, e instanceof TooLarge ? 413 : 400, { error: e instanceof Error ? e.message : String(e) });
    }
    try {
      await simulate(r);
    } catch (e) {
      return reply(res, 422, { error: explainUnknown(e) });
    }
    if (!daily.take()) return reply(res, 429, { error: "The relayer's daily limit is used up. Pay the gas yourself or try tomorrow." });
    try {
      const hash = await serial(() => sendLegacy(encode(r)));
      console.log(`${new Date().toISOString()} ${r.kind} #${r.streamId} → ${hash}`);
      return reply(res, 200, { hash });
    } catch (e) {
      return reply(res, 502, { error: explainUnknown(e) });
    }
  });

  const port = Number(process.env.RELAYER_PORT ?? 8787);
  const host = process.env.RELAYER_HOST?.trim() || "127.0.0.1";
  server.listen(port, host, () => {
    console.log(`TwoWeeks relayer ${relayer.address} on chain ${ctx.chainId}, TwoWeeks ${twoWeeks}`);
    console.log(`POST http://${host}:${port}/relay  (withdraw | advanceWithSig only)`);
  });
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
