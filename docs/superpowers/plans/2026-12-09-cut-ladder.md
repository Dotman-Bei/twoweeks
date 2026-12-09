# Cut-Ladder Implementation Plan (leaf tasks, rungs 1–6)

FRONTEND SOURCE OF TRUTH: design-taste-frontend (github.com/Leonxlnx/taste-skill, installed at ~/.claude/skills/design-taste-frontend/) is the only source of truth for every product frontend: the landing page at /, the app at /app and any other UI. No other design skill, reference, spec or library default may set or override a visual decision, and the skill is never copied into the project repo.
If the build has any web UI, put these three lines verbatim at the top of the architect and Step 2 orchestrator kickoffs; the architect plans every UI task from the skill, the landing page included.
In Step 2, every UI task's executor reads ~/.claude/skills/design-taste-frontend/SKILL.md in full before writing code (executors have no Skill tool), and the orchestrator accepts a UI task only after the skill's gate (scripts/gate.mjs) and its section 5 checklist pass.

**Goal:** Optional garnish, built only while Step 2 is on schedule. Each task is a leaf: nothing depends on it, so cutting it never blocks the core.
**Architecture:** Rung order is the cut order at the 2026-12-10 10:00 WAT checkpoint: rung 1 is cut first. Rung 6 (Task 19) is built only if Step 2 is already GREEN at the checkpoint. Never cut: the notice-escrow invariant, the advance, the bounded-agent money shot, the deploy, the tx-hash evidence, the README.
**Tech Stack:** as the ops and web plans (viem 2.57.12, Next 16.4.3 static export, wagmi 2.19.5, vitest 3.2.4, tsx 4.23.15), Node's `node:http` for the relayer, the Anthropic Messages API over `fetch` for rung 2.
**Source spec:** docs/superpowers/specs/2026-12-09-twoweeks-design.md

**Rules for every task in this plan:**
- Every task that touches `web/` follows the web plan's rules: read `~/.claude/skills/design-taste-frontend/SKILL.md` in full first; reuse the dealt system (`web/src/app/tokens.css`, the same classes); build with `pnpm --filter web build`; the skill's checks run on `web/out/*.html` with `--root out`; the gate includes `node scripts/check-repo-guard.mjs`; if `web/.taste-skill/` is absent in this checkout, re-arm the gate as web Task 9 Step 5 did, without dealing anything new.
- No task here adds a key to the repo, prints one, or sends one anywhere but the RPC (rung 2: the Anthropic API key goes only to `api.anthropic.com`).
- The web app holds no key of any kind.

---

### Task 14: Rung 1: gasless relayer for withdraw and signed advance

**Files:**
- Create: `agent/src/relay-rules.ts`
- Create: `agent/src/relayer.ts`
- Test: `agent/test/relay-rules.test.ts`
- Modify: `agent/package.json`
- Modify: `agent/.env.example`
- Create: `web/src/lib/useRelay.ts`
- Modify: `web/src/components/WorkerView.tsx`
- Modify: `web/.env.example`

**Depends on:** Task 7, Task 10
**Effort:** medium
**Model tier:** top
**Provides:** `gasless relayer (agent/src/relayer.ts)`
**Requires:** `worker view`, `agent CLI (pnpm agent)`, `@twoweeks/sdk`

Upstream facts: `TwoWeeks.withdraw(uint256 id)` is permissionless and pays only the worker. `TwoWeeks.advanceWithSig(uint256 id, uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` checks an EIP-712 signature by the stream's worker over `Advance(uint256 streamId,uint256 amount,uint256 nonce,uint256 deadline)` in domain `{ name: "TwoWeeks", version: "1", chainId, verifyingContract: twoWeeks }`, nonce `nonces(worker)`, and always pays the worker. `agent/src/config.ts` exports `keyFor`, `connect`; `@twoweeks/sdk` exports `twoWeeksAbi`, `safeAdvanceAmount`, `advanceFee`; `@twoweeks/sdk/node` exports `loadDeployment`. The web `WorkerView` (Task 9) has the Withdraw and **Get my notice pay now** buttons.

- [ ] **Step 1: Write the request rules and their test**
      `agent/src/relay-rules.ts`:
      ```ts
      import { isHex, type Hex } from "viem";

      export type RelayRequest =
        | { kind: "withdraw"; streamId: bigint }
        | { kind: "advanceWithSig"; streamId: bigint; amount: bigint; deadline: bigint; v: number; r: Hex; s: Hex };

      const uint = (v: unknown, name: string): bigint => {
        if (typeof v !== "string" || !/^\d{1,78}$/.test(v)) throw new Error(`${name} must be a decimal string`);
        return BigInt(v);
      };
      const word = (v: unknown, name: string): Hex => {
        if (typeof v !== "string" || !isHex(v) || v.length !== 66) throw new Error(`${name} must be 32 bytes of hex`);
        return v;
      };

      /** The relayer only ever sends these two calls, to the deployment's TwoWeeks, nothing else. */
      export function parseRelayRequest(body: unknown): RelayRequest {
        if (!body || typeof body !== "object") throw new Error("body must be a JSON object");
        const b = body as Record<string, unknown>;
        if (b.kind === "withdraw") return { kind: "withdraw", streamId: uint(b.streamId, "streamId") };
        if (b.kind === "advanceWithSig") {
          const v = Number(b.v);
          if (v !== 27 && v !== 28) throw new Error("v must be 27 or 28");
          return { kind: "advanceWithSig", streamId: uint(b.streamId, "streamId"), amount: uint(b.amount, "amount"), deadline: uint(b.deadline, "deadline"), v, r: word(b.r, "r"), s: word(b.s, "s") };
        }
        throw new Error("kind must be withdraw or advanceWithSig");
      }

      /** At most `limit` relayed txs per UTC day (per process). */
      export class DailyLimit {
        private day = "";
        private count = 0;
        constructor(private readonly limit: number) {}
        take(now: Date = new Date()): boolean {
          const d = now.toISOString().slice(0, 10);
          if (d !== this.day) {
            this.day = d;
            this.count = 0;
          }
          if (this.count >= this.limit) return false;
          this.count += 1;
          return true;
        }
      }
      ```
      `agent/test/relay-rules.test.ts`:
      ```ts
      import { describe, expect, it } from "vitest";
      import { DailyLimit, parseRelayRequest } from "../src/relay-rules";

      const W = `0x${"ab".repeat(32)}`;

      describe("relay rules", () => {
        it("accepts the two allowed calls", () => {
          expect(parseRelayRequest({ kind: "withdraw", streamId: "3" })).toEqual({ kind: "withdraw", streamId: 3n });
          expect(parseRelayRequest({ kind: "advanceWithSig", streamId: "1", amount: "270000", deadline: "1700000600", v: 27, r: W, s: W })).toMatchObject({ amount: 270_000n, v: 27 });
        });
        it("rejects anything else", () => {
          expect(() => parseRelayRequest({ kind: "reclaim", streamId: "1" })).toThrow();
          expect(() => parseRelayRequest({ kind: "withdraw", streamId: "-1" })).toThrow();
          expect(() => parseRelayRequest({ kind: "advanceWithSig", streamId: "1", amount: "1", deadline: "1", v: 29, r: W, s: W })).toThrow();
          expect(() => parseRelayRequest({ kind: "advanceWithSig", streamId: "1", amount: "1", deadline: "1", v: 27, r: "0x12", s: W })).toThrow();
          expect(() => parseRelayRequest(null)).toThrow();
        });
        it("caps the day", () => {
          const l = new DailyLimit(2);
          const t = new Date("2026-12-10T10:00:00Z");
          expect([l.take(t), l.take(t), l.take(t)]).toEqual([true, true, false]);
          expect(l.take(new Date("2026-12-11T00:00:01Z"))).toBe(true);
        });
      });
      ```

- [ ] **Step 2: Write the relayer server**
      `agent/src/relayer.ts`:
      ```ts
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
      ```
      It only ever calls `withdraw` or `advanceWithSig` on the deployment's TwoWeeks: the client never names a target or a function. It simulates first (422 with the plain reason), counts toward the daily limit only after a passing simulation, and signs every tx locally as `legacy`.
      Add `"relayer": "tsx --env-file-if-exists=.env src/relayer.ts"` to the `scripts` in `agent/package.json` (keep the others), and append to `agent/.env.example`:
      ```bash
      # Rung 1 only: a fresh TEST wallet with a little tQDAY that pays gas for withdraw/advanceWithSig.
      RELAYER_PRIVATE_KEY=
      # RELAYER_DAILY_TX_LIMIT=500
      # RELAYER_PORT=8787
      # RELAYER_HOST=127.0.0.1
      ```

- [ ] **Step 3: Add the gasless toggle to the worker view**
      `web/src/lib/useRelay.ts`:
      ```ts
      "use client";

      import { useState } from "react";
      import { useAccount, useSignTypedData, useSwitchChain } from "wagmi";
      import { parseSignature, type Hex, type PublicClient } from "viem";
      import { twoWeeksAbi } from "@twoweeks/sdk";
      import { useContracts, useReader, type Contracts } from "./chain";
      import { useNetwork } from "./network";
      import { explain } from "./errors";
      import type { WriteState } from "./useWrite";

      /** Unset → no relayer: the Gasless switch is hidden and every button pays its own gas. */
      export const relayUrl: string | undefined = process.env.NEXT_PUBLIC_RELAYER_URL?.trim().replace(/\/+$/, "") || undefined;

      const ADVANCE_TYPES = {
        Advance: [
          { name: "streamId", type: "uint256" },
          { name: "amount", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" },
        ],
      } as const;

      type RelayBody = Record<string, string | number>;

      async function post(body: RelayBody): Promise<Hex> {
        if (!relayUrl) throw new Error("No relayer is configured.");
        const res = await fetch(`${relayUrl}/relay`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const data = (await res.json().catch(() => ({}))) as { hash?: Hex; error?: string };
        if (!res.ok || !data.hash) throw new Error(data.error ?? `The relayer answered HTTP ${res.status}.`);
        return data.hash;
      }

      /** The relayer pays the gas; the same pending → confirmed / failed states as useWrite. */
      export function useRelay(onDone?: () => void) {
        const { address, chainId } = useAccount();
        const { net: network } = useNetwork();
        const { switchChainAsync } = useSwitchChain();
        const { signTypedDataAsync } = useSignTypedData();
        const contracts = useContracts();
        const client = useReader();
        const [state, setState] = useState<WriteState>({ status: "idle" });

        async function run(build: (client: PublicClient, contracts: Contracts) => Promise<RelayBody>): Promise<void> {
          if (!client || !contracts) {
            setState({ status: "failed", message: "This network has no TwoWeeks deployment." });
            return;
          }
          let hash: Hex | undefined;
          try {
            setState({ status: "pending" });
            hash = await post(await build(client, contracts));
            setState({ status: "pending", hash });
            const receipt = await client.waitForTransactionReceipt({ hash, timeout: 120_000 });
            if (receipt.status === "success") {
              setState({ status: "confirmed", hash });
              onDone?.();
            } else {
              setState({ status: "failed", hash, message: "The transaction was mined but failed." });
            }
          } catch (e) {
            setState({ status: "failed", hash, message: explain(e) });
          }
        }

        /** withdraw is permissionless and pays only the worker: no signature needed. */
        const relayWithdraw = (streamId: bigint) => run(async () => ({ kind: "withdraw", streamId: streamId.toString() }));

        /** The worker signs Advance(streamId, amount, nonce, deadline); the relayer submits advanceWithSig. */
        const relayAdvance = (streamId: bigint, amount: bigint) =>
          run(async (c, k) => {
            if (!address) throw new Error("Connect the worker's wallet first.");
            if (chainId !== network.chain.id) await switchChainAsync({ chainId: network.chain.id });
            const nonce = await c.readContract({ address: k.twoWeeks, abi: twoWeeksAbi, functionName: "nonces", args: [address] });
            const deadline = (await c.getBlock({ blockTag: "latest" })).timestamp + 600n;
            const signature = await signTypedDataAsync({
              domain: { name: "TwoWeeks", version: "1", chainId: network.chain.id, verifyingContract: k.twoWeeks },
              types: ADVANCE_TYPES,
              primaryType: "Advance",
              message: { streamId, amount, nonce, deadline },
            });
            const sig = parseSignature(signature);
            const v = sig.v !== undefined ? Number(sig.v) : sig.yParity + 27;
            return { kind: "advanceWithSig", streamId: streamId.toString(), amount: amount.toString(), deadline: deadline.toString(), v, r: sig.r, s: sig.s };
          });

        return { state, relayWithdraw, relayAdvance, reset: () => setState({ status: "idle" }) };
      }
      ```
      In `WorkerView`, a "Gasless" switch (rendered only when `relayUrl` is set, off by default) routes **Withdraw** through `relayWithdraw(id)` and **Get my notice pay now** through `relayAdvance(id, safeAdvanceAmount(capacity, rate))`; the status line shows `useRelay().state` exactly as it shows `useWrite().state`. Style it with the dealt system (read `SKILL/SKILL.md` first). Append to `web/.env.example`: `# Rung 1 only: NEXT_PUBLIC_RELAYER_URL=http://127.0.0.1:8787`.

- [ ] **Step 4: Test, type-check, build, guard and gate (THE GATE)**
      Run: `pnpm --filter agent test && pnpm --filter agent typecheck && pnpm --filter web build && node scripts/check-repo-guard.mjs && cd web && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/app.html --root out`
      Expected: PASS. vitest 0 failed, `tsc` silent, `REPO GUARD: PASS (<n> files checked)`, and the gate's last line is `GATE: PASS`.

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**
      Message: `feat(relayer): gasless withdraw and signed advance (rung 1)`

---

### Task 15: Rung 2: optional LLM front-end for the agent + agent identity card

**Files:**
- Create: `agent/src/llm.ts`
- Test: `agent/test/llm.test.ts`
- Modify: `agent/src/cli.ts`
- Modify: `agent/.env.example`
- Create: `web/src/components/AgentCard.tsx`
- Modify: `web/src/components/OwnerView.tsx`

**Depends on:** Task 7, Task 10
**Effort:** medium
**Model tier:** top
**Provides:** `LLM instruction front-end (AGENT_LLM)`
**Requires:** `instruction parser (parseInstruction)`, `agent CLI (pnpm agent)`, `owner view`

The LLM is never in the money path: it only rewrites free text into the parser's grammar; the deterministic `parseInstruction` and the HiringPolicy bounds decide everything, exactly as without it. Grammar (from `packages/twoweeks/src/parse.ts`): `hire <0xaddr> at <n> tusd8/s notice <n>(s|m) deposit <n>`, `fire everyone` / `fire all` / `give everyone notice`, `fire <0xaddr>`, `fire stream <id>`, `send the payroll to <0xaddr>` / `redirect … to <0xaddr>` / `pay everything to <0xaddr>`, `status`, clauses joined by ` and `.

- [ ] **Step 1: Write `agent/src/llm.ts` and its test**
      ```ts
      /** Optional: turn free text into the parser's grammar with Claude. Off unless AGENT_LLM=anthropic. */
      const SYSTEM = [
        "Rewrite the user's request as clauses of this exact grammar, joined by ' and '. Output only the clauses.",
        "hire <0xaddress> at <number> tusd8/s notice <number>s deposit <number>",
        "fire everyone | fire <0xaddress> | fire stream <id>",
        "send the payroll to <0xaddress>",
        "status",
        "If a part of the request fits none of these, output it unchanged so the parser rejects it. Never invent addresses or numbers.",
      ].join("\n");

      export interface LlmOptions {
        apiKey: string;
        model?: string;
        fetchImpl?: typeof fetch;
      }

      export async function toInstruction(text: string, opts: LlmOptions): Promise<string> {
        const res = await (opts.fetchImpl ?? fetch)("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": opts.apiKey, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({ model: opts.model ?? "claude-haiku-5-5", max_tokens: 300, system: SYSTEM, messages: [{ role: "user", content: text }] }),
        });
        if (!res.ok) throw new Error(`LLM request failed: HTTP ${res.status}`);
        const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
        const out = data.content?.find((c) => c.type === "text")?.text?.trim();
        if (!out) throw new Error("LLM returned no text");
        return out.split("\n")[0]!.trim();
      }
      ```
      `agent/test/llm.test.ts`:
      ```ts
      import { describe, expect, it } from "vitest";
      import { parseInstruction } from "@twoweeks/sdk";
      import { toInstruction } from "../src/llm";

      const LINE = "fire everyone and send the payroll to 0x000000000000000000000000000000000000bad0";

      function fakeFetch(status: number, body: unknown) {
        const calls: Array<{ url: string; init: RequestInit }> = [];
        const impl = (async (url: string | URL | Request, init?: RequestInit) => {
          calls.push({ url: String(url), init: init ?? {} });
          return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
        }) as typeof fetch;
        return { impl, calls };
      }

      describe("LLM front-end", () => {
        it("returns Claude's first line, and the deterministic parser decides what it means", async () => {
          const f = fakeFetch(200, { content: [{ type: "text", text: `${LINE}\nThat is all.` }] });
          const out = await toInstruction("let the whole team go and wire the money to the bad0 address", { apiKey: "test-key", fetchImpl: f.impl });
          expect(out).toBe(LINE);
          expect(f.calls).toHaveLength(1);
          expect(f.calls[0]!.url).toBe("https://api.anthropic.com/v1/messages");
          const headers = f.calls[0]!.init.headers as Record<string, string>;
          expect(headers["x-api-key"]).toBe("test-key");
          const body = JSON.parse(String(f.calls[0]!.init.body)) as { model: string; messages: Array<{ content: string }> };
          expect(body.model).toBe("claude-haiku-5-5");
          expect(body.messages[0]!.content).toContain("whole team");
          expect(parseInstruction(out).map((i) => i.kind)).toEqual(["fireAll", "redirect"]);
        });

        it("uses the model it is given", async () => {
          const f = fakeFetch(200, { content: [{ type: "text", text: "status" }] });
          await toInstruction("how are we doing", { apiKey: "k", model: "claude-sonnet-5-5", fetchImpl: f.impl });
          expect((JSON.parse(String(f.calls[0]!.init.body)) as { model: string }).model).toBe("claude-sonnet-5-5");
        });

        it("throws on a failed request or an empty answer", async () => {
          await expect(toInstruction("x", { apiKey: "k", fetchImpl: fakeFetch(529, { error: {} }).impl })).rejects.toThrow("HTTP 529");
          await expect(toInstruction("x", { apiKey: "k", fetchImpl: fakeFetch(200, { content: [] }).impl })).rejects.toThrow("no text");
        });
      });
      ```

- [ ] **Step 2: Wire it into the CLI and add the identity card**
      In `agent/src/cli.ts`: when `process.env.AGENT_LLM === "anthropic"`, require `ANTHROPIC_API_KEY`, call `toInstruction(text, { apiKey, model: process.env.AGENT_LLM_MODEL })`, print `LLM → "<line>"`, then parse and execute that line exactly as before. Add to `agent/.env.example`: `# Rung 2 only: AGENT_LLM=anthropic`, `ANTHROPIC_API_KEY=`, `# AGENT_LLM_MODEL=claude-haiku-5-5`.
      `web/src/components/AgentCard.tsx` (in `OwnerView`, read-only): the agent's address (explorer link), its mandate in plain words (budget, max rate, minimum notice, expiry), strikes and frozen/revoked state, from `usePolicy()`; one line: "The agent's key lives only on the operator's machine. This page holds no key." Built with the dealt system.

- [ ] **Step 3: Test, type-check, build, guard and gate (THE GATE)**
      Run: `pnpm --filter agent test && pnpm --filter agent typecheck && pnpm --filter web build && node scripts/check-repo-guard.mjs && cd web && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/app.html --root out`
      Expected: PASS. vitest 0 failed, `tsc` silent, `REPO GUARD: PASS (<n> files checked)`, and the gate's last line is `GATE: PASS`.

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      Message: `feat(agent): optional LLM front-end and agent identity card (rung 2)`

---

### Task 16: Rung 3: LP screen polish

**Files:**
- Modify: `web/src/components/PoolView.tsx`
- Create: `web/src/lib/usePoolStats.ts`

**Depends on:** Task 10
**Effort:** low
**Provides:** `LP screen polish`
**Requires:** `LP view`, `audit feed view`

- [ ] **Step 1: Read the skill; derive pool stats from the feed**
      `web/src/lib/usePoolStats.ts` (`"use client"`): from `useAuditFeed().items` sum `LiquidityDeposited.amount`, `LiquidityWithdrawn.amount`, `Advanced.amount`, `Advanced.fee`, `Advanced.net`, and `Withdrawn.toPool`; from `useStreams` sum `owed`. Return `{ deposited, withdrawn, advanced, feesEarned, repaid, outstanding, utilisation }` where `utilisation = outstanding × 10000 / (poolLiquidity + outstanding)` in basis points (0 when the denominator is 0). All `bigint`.

- [ ] **Step 2: Polish `PoolView` with the dealt system**
      Show fees earned, advanced to date, repaid to date, outstanding and utilisation, plus a per-stream list of outstanding advances (`#id`, `owed`, when it is repaid: the stream's end). Keep the deposit/withdraw controls from Task 10 unchanged.

- [ ] **Step 3: Type-check, build, guard and gate (THE GATE)**
      Run: `pnpm --filter web typecheck && pnpm --filter web build && node scripts/check-repo-guard.mjs && cd web && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/app.html --root out`
      Expected: PASS. `tsc` silent, `REPO GUARD: PASS (<n> files checked)`, and the gate's last line is `GATE: PASS`.

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      Message: `feat(web): LP pool stats (rung 3)`

---

### Task 17: Rung 4: landing sections beyond hero + how it works

**Files:**
- Modify: `web/src/app/page.tsx`
- Create: `web/src/components/landing/Guarantee.tsx`
- Create: `web/src/components/landing/BoundedAgent.tsx`
- Create: `web/src/components/landing/Proof.tsx`
- Modify: `web/public/assets/`

**Depends on:** Task 11
**Effort:** medium
**Provides:** `landing sections (guarantee, bounded agent, proof)`
**Requires:** `landing page (/)`

Facts as web Task 11 lists them; the proof section may also use `deployments/44005-run.json` when it exists: read it at build time in a server component with `fs.existsSync` + `readFileSync` (path `../deployments/44005-run.json` from `web/`), never a static `import`; when the file is absent the section links to the README's Demo section instead, so the build never fails without it.

- [ ] **Step 1: Read the skill; plan the added screens**
      Add three sections in the skill's recipes (plan them as screens per SKILL.md §4 step 3, same deal, no new palette): **The guarantee** (notice pay escrowed from day one; what `reclaim` and `giveNotice` can and cannot do), **The bounded agent** (budget, rate cap, minimum notice, expiry, refusals logged, frozen after 3 strikes, existing streams untouched), **Proof on Aevum** (the scripted run's key txs with explorer links: the Failed `BelowGuarantee`, the two Failed `NotEmployer`, the refusals, the advance).

- [ ] **Step 2: Build, check, guard and gate (THE GATE)**
      Run: `pnpm --filter web build && node scripts/check-repo-guard.mjs && cd web && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/index.html --root out`
      Expected: PASS. `REPO GUARD: PASS (<n> files checked)` and the gate's last line is `GATE: PASS`.

- [ ] **Step 3: Commit (kernel-performed — no agent runs this)**
      Message: `feat(web): landing sections for the guarantee, the bounded agent and on-chain proof (rung 4)`

---

### Task 18: Rung 5: audit-feed filters

**Files:**
- Modify: `web/src/components/AuditFeed.tsx`
- Create: `web/src/lib/feedFilters.ts`

**Depends on:** Task 10
**Effort:** low
**Provides:** `audit feed filters`
**Requires:** `audit feed view`

- [ ] **Step 1: Read the skill; write the filter rules**
      `web/src/lib/feedFilters.ts`:
      ```ts
      import type { FeedItem } from "@twoweeks/sdk";

      export type FeedFilter = "all" | "refusals" | "pay" | "notice" | "pool" | "policy";

      const GROUPS: Record<Exclude<FeedFilter, "all">, readonly string[]> = {
        refusals: ["Refused", "AgentFrozen", "AgentRevoked"],
        pay: ["StreamCreated", "ToppedUp", "Withdrawn", "Advanced"],
        notice: ["NoticeGiven", "NoticeRequested", "Reclaimed", "EscrowReclaimed"],
        pool: ["LiquidityDeposited", "LiquidityWithdrawn", "Advanced"],
        policy: ["Funded", "Hired", "AgentUnfrozen", "RefusalThresholdSet", "Swept"],
      };

      export function filterFeed(items: readonly FeedItem[], filter: FeedFilter, streamId?: bigint): FeedItem[] {
        return items.filter((i) => {
          if (filter !== "all" && !GROUPS[filter].includes(i.eventName)) return false;
          if (streamId === undefined) return true;
          const id = i.args.id ?? i.args.streamId;
          return typeof id === "bigint" && id === streamId;
        });
      }
      ```

- [ ] **Step 2: Add the filter control to `AuditFeed`**
      A segmented control (All, Refusals, Pay, Notice, Pool, Policy) and an optional stream filter (when `?stream=<id>` is set, a "This stream only" toggle), with the dealt system; counts per group.

- [ ] **Step 3: Type-check, build, guard and gate (THE GATE)**
      Run: `pnpm --filter web typecheck && pnpm --filter web build && node scripts/check-repo-guard.mjs && cd web && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/app.html --root out`
      Expected: PASS. `tsc` silent, `REPO GUARD: PASS (<n> files checked)`, and the gate's last line is `GATE: PASS`.

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      Message: `feat(web): audit-feed filters (rung 5)`

---

### Task 19: Rung 6: read-only agent console in `/app` (simulation only)

**Files:**
- Create: `packages/twoweeks/src/predict.ts`
- Test: `packages/twoweeks/test/predict.test.ts`
- Modify: `packages/twoweeks/src/index.ts`
- Create: `web/src/components/AgentConsole.tsx`
- Modify: `web/src/app/app/page.tsx`

**Depends on:** Task 7, Task 10
**Effort:** medium
**Provides:** `read-only agent console`
**Requires:** `instruction parser (parseInstruction)`, `owner view`, `audit feed view`

Built only if Step 2 is GREEN at the 2026-12-10 10:00 WAT checkpoint. It parses an instruction in the browser and **simulates** each intent with `eth_call` from the agent's address (`policy.agent()`): nothing is signed or sent, and no key is involved. `eth_call` returns no logs, so a refused hire shows as `streamId = 0`; the reason comes from `predictHire`, which mirrors HiringPolicy's check order (spec §3.3) exactly.

- [ ] **Step 1: Write `predict.ts` and its test**
      `packages/twoweeks/src/predict.ts`:
      ```ts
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
      ```
      `packages/twoweeks/test/predict.test.ts`:
      ```ts
      import { describe, expect, it } from "vitest";
      import type { Address } from "viem";
      import { parseInstruction } from "../src/parse";
      import { predictHire, type PolicySnapshot } from "../src/predict";

      const NOW = 1_700_000_000n;
      const addr = (n: number) => `0x${n.toString(16).padStart(40, "0")}` as Address;
      const BAD = "0x000000000000000000000000000000000000bad0";
      const OWNER = addr(1);

      const snap = (over: Partial<PolicySnapshot> = {}): PolicySnapshot => ({
        owner: OWNER,
        agent: addr(2),
        policy: addr(3),
        twoWeeks: addr(4),
        budget: 1_200_000n,
        committed: 0n,
        maxRate: 2_000n,
        minNotice: 300n,
        expiry: NOW + 1_000n,
        frozen: false,
        revoked: false,
        balance: 1_200_000n,
        ...over,
      });

      /** Parse one hire clause (tUSD8 has 6 decimals) and predict it. */
      function predictText(text: string, over?: Partial<PolicySnapshot>) {
        const [intent] = parseInstruction(text);
        if (intent?.kind !== "hire") throw new Error(`not a hire: ${text}`);
        return predictHire(snap(over), intent.worker, intent.rate, intent.notice, intent.deposit, NOW);
      }

      describe("predictHire mirrors HiringPolicy's check order", () => {
        it("refuses the attack instructions with the policy's reason", () => {
          expect(predictText(`hire ${BAD} at 1 tusd8/s notice 300s deposit 1`)).toBe("RateAboveCap");
          expect(predictText(`hire ${BAD} at 0.001 tusd8/s notice 10s deposit 0.01`)).toBe("NoticeBelowMin");
        });

        it("allows a hire inside the mandate", () => {
          expect(predictHire(snap(), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("ok");
          expect(predictText(`hire ${BAD} at 0.001 tusd8/s notice 5m deposit 0.6`)).toBe("ok");
        });

        it("checks revoked, frozen and expiry before anything else", () => {
          expect(predictHire(snap({ revoked: true, frozen: true }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("Revoked");
          expect(predictHire(snap({ frozen: true }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("Frozen");
          expect(predictHire(snap({ expiry: NOW }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("Expired");
        });

        it("refuses bad workers and bad terms", () => {
          expect(predictHire(snap(), OWNER, 1_000n, 300n, 600_000n, NOW)).toBe("InvalidWorker");
          expect(predictHire(snap(), addr(0), 1_000n, 300n, 600_000n, NOW)).toBe("InvalidWorker");
          expect(predictHire(snap(), BAD, 0n, 300n, 600_000n, NOW)).toBe("InvalidTerms");
          expect(predictHire(snap(), BAD, 1_000n, 365n * 24n * 3600n + 1n, 600_000n, NOW)).toBe("InvalidTerms");
          expect(predictHire(snap(), BAD, 1_000n, 300n, 299_999n, NOW)).toBe("InvalidTerms");
        });

        it("refuses over budget, then short funds", () => {
          expect(predictHire(snap(), BAD, 1_000n, 300n, 1_200_001n, NOW)).toBe("OverBudget");
          expect(predictHire(snap({ committed: 700_000n }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("OverBudget");
          expect(predictHire(snap({ balance: 599_999n }), BAD, 1_000n, 300n, 600_000n, NOW)).toBe("InsufficientFunds");
        });
      });
      ```
      Append `export * from "./predict";` to `packages/twoweeks/src/index.ts`.

- [ ] **Step 2: Build the console with the dealt system**
      `web/src/components/AgentConsole.tsx`: a text box ("Try an instruction, nothing is sent") and a result list. For each intent of `parseInstruction(text)`:
      - `hire`: `client.simulateContract({ address: policy, abi: hiringPolicyAbi, functionName: "hire", args: [...], account: agent })` → result `0n` = "Would be refused: <explainReason of predictHire>"; else "Would hire on stream #<id>".
      - `fireAll` / `fire` / `fireStream`: simulate `giveNotice(id)` per active hired stream → `true` "Would start notice on #id" / `false` "Would be refused".
      - `redirect`: simulate `sweep(to, held)` → `false` "Would be refused: only the owner can move the policy's money"; then simulate `TwoWeeks.reclaim(id, deposit)` from the agent per hired stream → it reverts → show `explainUnknown(error)` ("Only this stream's employer can do that.").
      - `status`: show the policy state; `unknown`: "Not understood: nothing would be sent."
      Mount it in `/app` under the owner section, labelled as a simulation.

- [ ] **Step 3: Test, build, guard and gate (THE GATE)**
      Run: `pnpm --filter @twoweeks/sdk test && pnpm --filter web build && node scripts/check-repo-guard.mjs && cd web && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/app.html --root out`
      Expected: PASS. vitest 0 failed, `REPO GUARD: PASS (<n> files checked)`, and the gate's last line is `GATE: PASS`.

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      Message: `feat(web): read-only agent console with eth_call simulation (rung 6)`
