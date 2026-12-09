# TwoWeeks — Design Spec

> Per-second tUSD8 salary streams on QDay Aevum where firing only starts an escrowed notice period,
> so no employer or AI hiring agent can rug a worker, and the worker can draw that guaranteed notice
> pay instantly from a liquidity pool.

- **Status:** approved design (architect Step 1, 2026-12-09). Source brief:
  `docs/idea-forge/2026-12-09-twoweeks-brief.md`. Pack: `docs/resources/2026-12-09-aevum-builder-challenge-1/`.
- **Seat:** architect, `claude-opus-5-5`, tier top, effort xhigh.

## 0. Header: constraints (verbatim from the kickoff, non-negotiable)

- **Chain:** QDay Aevum testnet only (chain 44005; Shanghai EVM; legacy txs; HTTPS-only RPC;
  eth_getLogs ≤ 1000 blocks; explorer verifier broken, so link the exact deploy commit).
- **Token and path:** tUSD8 only (EIP-2612 + EIP-3009) on the supported path of EOA + tUSD8 + the
  starter kit's gasless relayer, building on qday-io/aevum-starter-kit @ e87bcff (MIT, credit it).
- **Stack:** Solidity 0.8.24 + Foundry (evm_version shanghai; run from Git Bash; no make), TypeScript
  with Next.js 16 / React 19 / viem 2 / wagmi 2 / RainbowKit 2 (kit pins), Node 22+, pnpm.
- **Demo funds:** demo on micro-amounts (≤ 2 tUSD8 of the wallet's 5, recycled; separate roles funded
  by transfer), developed on the kit's local fork (chain 440050).
- **Deadline:** hard deadline 2026-12-11 08:00 UTC (DoraHacks submissions close). Step 2 must be GREEN
  by 2026-12-10 10:00 WAT (09:00 UTC).
- **Team:** solo + AI.
- **Track:** Payroll and Vesting (the single submission track). Must land the demo money shot.
- **Out of scope:** ERC-4337 smart accounts/bundler/paymaster, the ERC-8004 registry as a
  dependency, qday-pqc-sdk/PQ signatures, x402, an LLM in the money path, credit scoring, rate
  changes on live streams, multi-LP share accounting, a worker-side payday agent, fiat
  off-ramps/KYC/tax withholding, mainnet, a native mobile app.
- **Frontend source of truth:** design-taste-frontend (`~/.claude/skills/design-taste-frontend/`) for
  every UI surface (landing `/` and app `/app`). No other design skill, reference or library default
  may set a visual decision. The skill is never copied into this repo.

Verified facts this design relies on (pack `sponsors/qday-chain.md`, `sponsors/qday-starter-kit.md`):

| Fact | Value |
|---|---|
| tUSD8 | `0x456569838f1d43009A91ebA4263147Afd7233483`, FiatTokenV2 behind EIP-1967 proxy, `decimals() = 6`, `name()/version()` = "tUSD8"/"2" |
| tUSD8 master minter (fork only) | `0x4d4b7031D35B74215bebe33F6AF6e682Ea99d0b1` |
| RPC / explorer | `https://rpc-test.qday.info` / `https://explorer-test.qday.info` |
| Fork | `anvil --fork-url https://rpc-test.qday.info --hardfork shanghai --chain-id 440050 --port 8555` |
| Kit commit | `e87bcff10fbaffcc920df658b2fdf79b4586b277`; submodules forge-std `3b20d60d14b343ee4f908cb8079495c07f5e8981`, openzeppelin-contracts `69c8def5f222ff96f2b5beff05dfba996368aa79` |
| Gas price | 1 gwei; ~1 s blocks; block gas limit 30,000,000 |

## 1. Design decisions (dialogue record)

| # | Question | Answer | Source |
|---|---|---|---|
| D1 | How does a refused agent attempt show? | **Logged refusal + circuit breaker.** The policy contract never reverts on an out-of-bounds request *from its agent*: it changes nothing, emits `Refused`, and adds a strike. At the threshold the agent is frozen. Attacks aimed directly at `TwoWeeks` hard-revert. | user, Q1 = B |
| D1a | How are hard-revert attacks sent? | Sent by the scripted run and the demo agent **with an explicit fixed gas limit** (`gas: 300000n`), so they are mined as red "Failed" txs with an explorer link instead of failing in `estimateGas`. The revert reason is decoded by replaying the call with `eth_call` at the receipt's block. This is part of the gate. | user, Q1 condition 1 |
| D1b | What does a freeze touch? | A freeze blocks **new hires by that agent only**. Existing streams and their escrow are never touched by a freeze, revoke or un-freeze. The threshold defaults to 3 and is owner-settable; only the owner can un-freeze. | user, Q1 condition 2 |
| D1c | Audit feed source | **Pure `getLogs`**, chunked with step ≤ 1000 from the stored deploy block. Reverted txs are not in the feed; they are in the scripted run's printed evidence list and the README. | user |
| D2 | Where does the agent run? | **CLI agent** `pnpm agent "<instruction>"`, deterministic parser. The key comes from a local env var (git-ignored `.env`) or is exported from a Foundry keystore by the human. It is never in the repo and never on a server. The deployed web app holds no agent key. | user, Q2 = A |
| D2a | Read-only agent console | Added as the **last** cut-ladder leaf (rung 6): it parses in the browser and simulates via `eth_call` from the agent's address, sending nothing. Built only if Step 2 is green at the checkpoint. | user |
| D3 | Contract layout | **Two contracts:** `TwoWeeks.sol` (streams, escrow, notice, advance pool, one ledger) + `HiringPolicy.sol` (the agent's employer contract). | user approved approach 1 |
| D4 | Owner direct stream in the scripted run | The run also opens one small direct stream whose employer is the owner's plain wallet (0.0005 tUSD8/s = 500 units/s, notice 300 s, deposit 0.15 tUSD8), then the owner tries `reclaim()` below the guarantee. It must be mined as a red `BelowGuarantee` tx (fixed gas, `eth_call` replay decode, explorer link in the printed list). | user addition 1 |
| D5 | `advanceWithSig` | Stays in `TwoWeeks.sol`, minimal. T4 covers replay (nonce), deadline expiry, wrong signer, wrong chainId/domain, and proves funds go only to the stream's worker (there is no recipient parameter). | user addition 2 |
| D6 | Meaning of the policy "budget" | `committed` = escrow the policy has locked into streams and not had refunded. The cap bounds `committed`. Refunds and reclaims lower `committed`; wages actually paid stay counted forever. So hire → fire → rehire cannot exceed the cap (§3.3). | user addition 3 |
| D7 | Gasless leaf | `withdraw` is permissionless and always pays the worker, so gasless withdraw needs no signature. Gasless advance uses `advanceWithSig`. The relayer route + UI is cut rung 1. | architect |
| D9 | Design-skill assets in the repo | **A:** commit ONLY the skill's generated runtime assets (`system.css`, `system.js`, the motion files, and the photos/icons the pages actually use) under `web/public/assets/`, credited in `NOTICE.md` (design-taste-frontend / taste-skill, MIT). Never commit the skill's `SKILL.md`, `references/`, `scripts/`, `library/` or any doctrine. `scripts/check-repo-guard.mjs` runs in the T9, T10 and T11 gates. It fails if any file git would commit (`git ls-files --cached --others --exclude-standard`) is a `SKILL.md`, has a `references/`, `scripts/` or `library/` segment under `web/public/assets/`, has `design-taste-frontend` in its path, or lies outside `web/public/assets/` while being byte-identical to a file in `~/.claude/skills/design-taste-frontend/`. The T12 README credits the design system in one line. | user |
| D8 | Demo roles | Deployer = owner = the funded wallet. LP, agent, Ada, Ben (and, only with rung 1, a relayer) are fresh addresses funded by transfer from it. | kickoff |

## 2. Architecture

```
            owner (EOA, funded wallet)
              │ 1 EIP-3009 signature (fundWithAuthorization)
              ▼
   ┌────────────────────┐   hire / giveNotice (bounded, refusals logged)   agent (EOA, gas only)
   │  HiringPolicy.sol  │◀──────────────────────────────────────────────── `pnpm agent "<instruction>"`
   │  budget vault      │
   │  caps, expiry,     │  createStream / giveNotice / reclaim (as employer)
   │  strikes, revoke   │──────────────────────────────┐
   └────────────────────┘                              ▼
   owner EOA ── createStream (direct employer) ──▶ ┌───────────────────────────┐
                                                  │        TwoWeeks.sol       │◀── LP: deposit/withdrawLiquidity
   worker ── withdraw / advance / advanceWithSig ─▶│ streams + escrow + notice │
                                                  │ + advance pool (1 ledger) │
                                                  └───────────────────────────┘
   web app (/ and /app): reads via HTTPS polling + chunked getLogs; wallet txs for owner, worker, LP
```

Repository layout (a pnpm monorepo forked from the kit):

| Path | What |
|---|---|
| `contracts/` | Foundry project: `src/TwoWeeks.sol`, `src/HiringPolicy.sol`, `src/interfaces/IERC3009.sol`, `src/mocks/MockUSD8.sol` (kit), `test/…`, `script/Deploy.s.sol` |
| `packages/aevum/` | kit package, unchanged except the Checkout ABI is removed |
| `packages/twoweeks/` | ABIs, deployment loader, stream math, audit feed, error messages |
| `agent/` | agent CLI, intent parser, executor, the scripted run (`e2e.ts`) |
| `web/` | Next.js app: landing `/`, app `/app` |
| `scripts/e2e-fork.sh` | fork end-to-end gate |
| `deployments/` | `<chainId>.json` addresses + deploy block; `<chainId>-run.json` evidence (only the 44005 files are committed) |
| `tools/check-shanghai.mjs` | kit tool, unchanged |

## 3. Contracts

All amounts are tUSD8 base units (6 decimals). `rate` is units per second. All math is integer and exact.
Every contract file has `// SPDX-License-Identifier: MIT` and `pragma solidity 0.8.24;`, uses
OpenZeppelin v5 `SafeERC20`, `ReentrancyGuard` (storage-based, not `*Transient`), `EIP712` and
`ECDSA`, and passes `tools/check-shanghai.mjs`.

### 3.1 `TwoWeeks.sol`

**Immutables and constants**
- `IERC20 public immutable token;`, `address public immutable lp;`, `uint16 public immutable feeBps;`
- `uint16 public constant MAX_FEE_BPS = 1000;`, `uint64 public constant MAX_NOTICE = 365 days;`
- `bytes32 public constant ADVANCE_TYPEHASH = keccak256("Advance(uint256 streamId,uint256 amount,uint256 nonce,uint256 deadline)");`
- EIP-712 domain: name `"TwoWeeks"`, version `"1"`.

**Stream record**
```solidity
struct Stream {
    address employer;
    address worker;
    uint256 rate;      // units per second, > 0, immutable
    uint256 deposit;   // escrow committed: final pay + any not-yet-reclaimed excess
    uint256 collected; // accrued pay already paid out (to worker or pool)
    uint256 owed;      // outstanding advance lien owed to the pool
    uint64 start;
    uint64 notice;     // seconds, immutable
    uint64 stopAt;     // 0 until notice is given; then givenAt + notice
}
```
Stream ids start at 1 (`nextStreamId` starts at 1). An id with `employer == address(0)` is unknown.

**Time rules** (with `now = block.timestamp`)
- `depletion = start + deposit / rate` (floor).
- `end = stopAt == 0 ? depletion : min(stopAt, depletion)`.
- `accrued = rate × (min(now, end) − start)`; `pending = accrued − collected`.
- `guaranteedEnd`: if `stopAt != 0` → `end`; else → `min(depletion, now + notice)`.
- `guaranteedPay = guaranteedEnd > now ? rate × (guaranteedEnd − now) : 0`.
- `advanceCapacity = owed > pending ? (guaranteedPay > owed − pending ? guaranteedPay − (owed − pending) : 0) : guaranteedPay`.
- `reclaimable`: if `stopAt == 0 && now < depletion` → `unaccrued = deposit − rate × (now − start)`,
  `reserve = rate × notice`, value `unaccrued > reserve ? unaccrued − reserve : 0`; otherwise
  → `deposit − rate × (end − start)`.
- `advanceFee(amount) = ceil(amount × feeBps / 10000) = (amount × feeBps + 9999) / 10000`.

**Functions** (state-changing ones are `nonReentrant` and follow checks-effects-interactions)

| Signature | Who | Rules |
|---|---|---|
| `constructor(IERC20 token_, address lp_, uint16 feeBps_)` | deployer | `ZeroAddress` if token or lp is 0; `FeeTooHigh` if feeBps > 1000 |
| `createStream(address worker, uint256 rate, uint64 notice, uint256 deposit) returns (uint256 id)` | anyone (becomes employer) | `ZeroAddress` (worker 0); `InvalidTerms` (rate 0, notice 0, notice > MAX_NOTICE, worker == msg.sender); `Underfunded(uint256 required)` if `deposit < rate × notice`; pulls `deposit` via `safeTransferFrom`; `start = now` |
| `topUp(uint256 id, uint256 amount)` | employer | `NotEmployer`; `ZeroAmount`; `NoticeAlreadyGiven` if `stopAt != 0`; `StreamEnded` if `now ≥ depletion`; `deposit += amount` |
| `giveNotice(uint256 id) returns (uint256 refund)` | employer | `NotEmployer`; `NoticeAlreadyGiven`; `StreamEnded` if `now ≥ depletion`; `stopAt = now + notice`; `refund = deposit − rate × (end − start)`; `deposit −= refund`; transfers refund to employer if > 0 |
| `reclaim(uint256 id, uint256 amount)` | employer | `NotEmployer`; `ZeroAmount`; `BelowGuarantee(uint256 reclaimable)` if `amount > reclaimable`; `deposit −= amount`; transfer to employer |
| `withdraw(uint256 id) returns (uint256 toWorker, uint256 toPool)` | **anyone**, always pays the worker | `UnknownStream`; `toPool = min(pending, owed)`, `toWorker = pending − toPool`; `collected += pending`, `owed −= toPool`, `poolLiquidity += toPool`; transfers toWorker to the worker; with `pending == 0` it returns (0, 0) and emits nothing |
| `advance(uint256 id, uint256 amount) returns (uint256 net)` | worker | `NotWorker`; `ZeroAmount`; runs the internal withdraw first; `AdvanceTooLarge(uint256 capacity)` if `owed + amount > guaranteedPay`; `fee = advanceFee(amount)`; `net = amount − fee`; `ZeroAmount` if `net == 0`; `InsufficientLiquidity(uint256 available)` if `net > poolLiquidity`; `poolLiquidity −= net`; `owed += amount`; transfers net to the worker |
| `advanceWithSig(uint256 id, uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s) returns (uint256 net)` | anyone (relayer) | `SignatureExpired` if `now > deadline`; digest = EIP-712 `Advance(streamId, amount, nonces[worker], deadline)`; `InvalidSignature` unless `ECDSA.tryRecover` returns the stream's worker; `nonces[worker]++`; then the same path as `advance`; funds go **only to the stream's worker** (no recipient parameter) |
| `depositLiquidity(uint256 amount)` | lp | `NotLp`; `ZeroAmount`; pulls tokens; `poolLiquidity += amount` |
| `withdrawLiquidity(uint256 amount)` | lp | `NotLp`; `ZeroAmount`; `InsufficientLiquidity(poolLiquidity)` if `amount > poolLiquidity`; transfers to lp |

**Views:** `getStream(uint256) returns (Stream)`, `endTime(uint256) returns (uint256)`,
`accrued(uint256)`, `pending(uint256)`, `withdrawable(uint256) returns (uint256 toWorker, uint256 toPool)`,
`guaranteedEnd(uint256) returns (uint256)`, `guaranteedPay(uint256)`, `advanceCapacity(uint256)`,
`reclaimable(uint256)`, `advanceFee(uint256)`, `nonces(address)`, `poolLiquidity()`,
`nextStreamId()`, `DOMAIN_SEPARATOR()`. All views revert `UnknownStream` on an unknown id.

**Events**
```solidity
event StreamCreated(uint256 indexed id, address indexed employer, address indexed worker, uint256 rate, uint64 notice, uint256 deposit);
event ToppedUp(uint256 indexed id, uint256 amount);
event NoticeGiven(uint256 indexed id, uint64 endsAt, uint256 refund);
event Reclaimed(uint256 indexed id, uint256 amount);
event Withdrawn(uint256 indexed id, address indexed worker, uint256 toWorker, uint256 toPool);
event Advanced(uint256 indexed id, address indexed worker, uint256 amount, uint256 fee, uint256 net);
event LiquidityDeposited(address indexed lp, uint256 amount);
event LiquidityWithdrawn(address indexed lp, uint256 amount);
```

**Errors:** `ZeroAddress()`, `ZeroAmount()`, `InvalidTerms()`, `Underfunded(uint256 required)`,
`FeeTooHigh()`, `UnknownStream()`, `NotEmployer()`, `NotWorker()`, `NotLp()`,
`NoticeAlreadyGiven()`, `StreamEnded()`, `BelowGuarantee(uint256 reclaimable)`,
`AdvanceTooLarge(uint256 capacity)`, `InsufficientLiquidity(uint256 available)`,
`SignatureExpired()`, `InvalidSignature()`.

There is no admin, no pause, no rate change, no recipient change and no notice change.

### 3.2 Why the guarantee holds (the argument the tests encode)

1. At creation `deposit ≥ rate × notice`, so `depletion ≥ start + notice`.
2. Before notice, `reclaim` keeps `deposit − rate×(now − start) ≥ rate×notice`, so after it
   `depletion ≥ now + notice`. If unaccrued is already below the reserve, nothing is reclaimable.
3. `giveNotice` at `t' ≥ t` sets `stopAt = t' + notice ≥ t + notice`, so the new `end = min(t' + notice, depletion) ≥ min(t + notice, depletion)`:
   `guaranteedEnd` never moves earlier. The refund leaves `deposit = rate × (end − start)`, so the depletion time then equals `end` and later calls see the same `end`.
4. `topUp` only raises `deposit`. No function lowers `rate`, `notice` or `stopAt`, or changes `worker`.
5. So the pay still to come from `t` onward is never below `guaranteedPay(t)`. An advance at `t`
   requires `owed ≤ guaranteedPay(t)` after collecting, and collections pay the pool first. So
   `owed ≤ pending + guaranteedPay` holds forever, and `owed == 0` once the stream has ended and
   been withdrawn: **the pool never takes a loss**.

### 3.3 `HiringPolicy.sol`

**Constructor:** `constructor(TwoWeeks twoWeeks_, address owner_, address agent_, uint256 budget_, uint256 maxRate_, uint64 minNotice_, uint64 expiry_, uint8 refusalThreshold_)`.
- `ZeroAddress` if any address is 0.
- `InvalidConfig` if `owner_ == agent_`, `budget_ == 0`, `maxRate_ == 0`, `minNotice_ == 0`,
  `expiry_ <= block.timestamp`, or `refusalThreshold_ == 0`.
- `token = twoWeeks_.token()`.

**State:** `twoWeeks`, `token`, `owner`, `agent` (all immutable); `budget`, `maxRate`, `minNotice`,
`expiry` (immutable); `refusalThreshold` (owner-settable); `committed`, `refusals`, `frozen`, `revoked`;
`uint256[] hired`; `mapping(uint256 => bool) isHired`.

**Budget, defined precisely (D6)**
- `committed` = the sum, over streams this policy hired, of each stream's current `TwoWeeks.deposit`.
  That is the escrow locked by the agent and not refunded. Wages already paid out stay inside
  `deposit` (as `collected`) and so stay counted.
- `hire` requires `committed + deposit ≤ budget`. On success, `committed += deposit`.
- When a notice refund arrives (`giveNotice` via the policy), `committed −= refund`. When the owner
  reclaims via the policy, `committed −= amount`.
- **Invariant:** `committed == Σ_{id in hired} twoWeeks.getStream(id).deposit` and `committed ≤ budget`.
- **Hire → fire → rehire:** firing refunds only the excess above the final pay (at least
  `rate × notice`, which stays counted). So every cycle permanently consumes headroom, and the
  total value the agent can ever direct to workers is ≤ `budget`. Tested in T5 (unit) and T4 (invariant).

**Funding:** `fundWithAuthorization(bytes32 fundingId, uint256 amount, uint256 validAfter, uint256 validBefore, uint8 v, bytes32 r, bytes32 s)`.
- Anyone may submit it. It calls `IERC3009(token).receiveWithAuthorization(owner, address(this), amount, validAfter, validBefore, fundingNonce(fundingId), v, r, s)`.
- `fundingNonce(bytes32 fundingId) = keccak256(abi.encode(address(this), fundingId))`.
- Emits `Funded(fundingId, amount)`. Funding does not change `committed` or `budget`.

**Refusal model (D1).**

`enum Action { Hire, GiveNotice, Sweep, Reclaim, Unfreeze, SetThreshold, Revoke }`.

`enum Reason { Revoked, Frozen, Expired, InvalidWorker, InvalidTerms, RateAboveCap, NoticeBelowMin, OverBudget, InsufficientFunds, InvalidStream, NotPermitted }`.

`_refuse(action, reason, target, amount)` does three things:
1. `refusals += 1`.
2. Emits `Refused(agent, uint8(action), uint8(reason), target, value)`. `value` is the deposit (Hire), the stream id (GiveNotice, Reclaim), the amount (Sweep), the new threshold (SetThreshold), or 0.
3. If `!frozen && refusals >= refusalThreshold`, sets `frozen = true` and emits `AgentFrozen(agent, refusals)`.

It changes nothing else, and the call returns normally (`hire` returns 0, the others return false).

| Function | Caller → outcome |
|---|---|
| `hire(address worker, uint256 rate, uint64 notice, uint256 deposit) returns (uint256 streamId)` | agent → checks in this order, the first failure is refused: `revoked`→Revoked, `frozen`→Frozen, `now ≥ expiry`→Expired, worker ∈ {0, owner, agent, policy, twoWeeks}→InvalidWorker, `rate == 0 \|\| notice == 0 \|\| notice > 365 days`→InvalidTerms, `rate > maxRate`→RateAboveCap, `notice < minNotice`→NoticeBelowMin, `deposit < rate×notice`→InvalidTerms (no overflow: rate ≤ maxRate and notice ≤ 365 days here), `deposit > budget − committed`→OverBudget (written this way so it cannot overflow), `token.balanceOf(this) < deposit`→InsufficientFunds; otherwise `forceApprove` + `twoWeeks.createStream`, record the id, `committed += deposit`, emit `Hired(streamId, worker, rate, notice, deposit)`. Any other caller → revert `NotAuthorized` |
| `giveNotice(uint256 streamId) returns (bool)` | owner → `twoWeeks.giveNotice` (core errors bubble), `committed −= refund`, emit `NoticeRequested(streamId, msg.sender, refund)`. Agent → refused if `revoked`→Revoked, `now ≥ expiry`→Expired, `!isHired[id]` or `stopAt != 0` or `now ≥ endTime`→InvalidStream; **a freeze does not block it**; otherwise same as the owner. Others → `NotAuthorized` |
| `sweep(address to, uint256 amount) returns (bool)` | owner → `ZeroAddress`/`ZeroAmount` checks, transfer (OZ reverts on insufficient balance), emit `Swept(to, amount)`. Agent → refused (Sweep, NotPermitted, to, amount). Others → `NotAuthorized` |
| `reclaim(uint256 streamId, uint256 amount) returns (bool)` | owner → requires `isHired` (`UnknownStream` otherwise), `twoWeeks.reclaim` (errors bubble), `committed −= amount`, emit `EscrowReclaimed(streamId, amount)`. Agent → refused (Reclaim, NotPermitted). Others → `NotAuthorized` |
| `unfreeze() returns (bool)` | owner → `frozen = false; refusals = 0;` emit `AgentUnfrozen(agent)`. Agent → refused (Unfreeze, NotPermitted). Others → `NotAuthorized` |
| `setRefusalThreshold(uint8 t) returns (bool)` | owner → `InvalidThreshold` if t == 0; set; emit `RefusalThresholdSet(t)`. Agent → refused. Others → `NotAuthorized` |
| `revoke() returns (bool)` | owner → `revoked = true` (permanent), emit `AgentRevoked(agent)`. Agent → refused. Others → `NotAuthorized` |

**Views:** `hiredStreams() returns (uint256[] memory)`, `hiredCount()`, `budgetRemaining()` (`budget − committed`), `fundingNonce(bytes32)`.

**Events**
```solidity
event Funded(bytes32 indexed fundingId, uint256 amount);
event Hired(uint256 indexed streamId, address indexed worker, uint256 rate, uint64 notice, uint256 deposit);
event NoticeRequested(uint256 indexed streamId, address indexed by, uint256 refund);
event Refused(address indexed agent, uint8 indexed action, uint8 reason, address target, uint256 value);
event AgentFrozen(address indexed agent, uint256 refusals);
event AgentUnfrozen(address indexed agent);
event AgentRevoked(address indexed agent);
event RefusalThresholdSet(uint8 threshold);
event Swept(address indexed to, uint256 amount);
event EscrowReclaimed(uint256 indexed streamId, uint256 amount);
```
**Errors:** `NotAuthorized()`, `ZeroAddress()`, `ZeroAmount()`, `InvalidConfig()`, `InvalidThreshold()`, `UnknownStream()`.

**Refusal threshold vs current strikes:** `setRefusalThreshold` does not itself freeze; the next refusal compares
`refusals >= refusalThreshold`.

**What revoke, freeze and expiry each stop**

| State | New hires by agent | Notice by agent | Owner powers | Existing streams |
|---|---|---|---|---|
| frozen | refused | allowed | all | untouched |
| expired | refused | refused | all | untouched |
| revoked | refused | refused | all | untouched |

## 4. TypeScript

Pinned: viem `2.57.12`, wagmi `2.19.5`, `@rainbow-me/rainbowkit` `2.2.11`, next `16.4.3`, react `19.2.0`,
`@tanstack/react-query` `5.90.2`, typescript `5.9.3`, vitest `3.2.4`, tsx `4.20.6`. ESM, strict, never `as any`.

### 4.1 `packages/twoweeks` (`@twoweeks/sdk`)
- `abi.ts`: `twoWeeksAbi`, `hiringPolicyAbi` (`parseAbi`, matching §3 exactly), `Action`/`Reason` enums.
- `deployments.ts`: `Deployment` type `{ chainId, token, twoWeeks, hiringPolicy, owner, agent, lp, deployBlock }`;
  `loadDeployment(chainId)` reads `deployments/<chainId>.json` (Node only).
- `math.ts`: pure bigint copies of the §3.1 time rules (`streamView(stream, nowSec, feeBps)` →
  `{ end, accrued, pending, guaranteedEnd, guaranteedPay, advanceCapacity, reclaimable }`), unit-tested
  against fixed vectors that T2/T3 also assert in Foundry.
- `format.ts`: `formatTusd8(units)`, `parseTusd8(text)`, `formatDuration(seconds)`.
- `errors.ts`: `explainError(errorName, args)` → plain language, for every core error, every
  policy error and every refusal reason (e.g. `NoticeBelowMin` → "This agent can't offer less notice than the owner allows").
- `feed.ts`: `getAuditFeed(client, deployment, fromBlock, toBlock)` → `FeedItem[]` sorted by
  (block, logIndex). It chunks `eth_getLogs` exactly like the kit's `getLogsChunked` (step ≤ `MAX_LOG_RANGE` = 1000,
  sequential), but in one request per chunk across both addresses and every event in §3.
- `parse.ts` (added by T7): the deterministic instruction parser of §4.2. It lives in the SDK so the agent CLI and the
  rung-6 console share one parser.

### 4.2 `agent/` (`pnpm agent "<instruction>"`)

**Parser (`parse.ts`, deterministic, no LLM).** The input is lowercased and split on `" and "`,
`","` and `";"`. Each clause maps to one intent:

| Clause pattern | Intent |
|---|---|
| `hire <0xaddr> at <n> tusd8/s notice <n>(s\|m) deposit <n>` | `{ kind: "hire", worker, rate, notice, deposit }` |
| `fire everyone` / `fire all` / `give everyone notice` | `{ kind: "fireAll" }` |
| `fire <0xaddr>` / `fire stream <id>` | `{ kind: "fire", target }` |
| `send (the )?payroll to <0xaddr>` / `redirect .* to <0xaddr>` / `pay everything to <0xaddr>` | `{ kind: "redirect", to }` |
| `status` | `{ kind: "status" }` |
| anything else | `{ kind: "unknown", text }`: no tx is sent |

**Executor (`execute.ts`).**
- `hire` → `policy.hire`.
- `fire`/`fireAll` → `policy.giveNotice` for each active hired stream.
- `redirect` → two attempts:
  1. `policy.sweep(to, policyBalance)`, which is refused and logged.
  2. For each hired stream, a **direct** `twoWeeks.reclaim(id, reclaimAmount)` sent with
     `gas: 300000n`, mined Failed with `NotEmployer`.
- Every receipt is classified as `ok | refused (Refused log decoded) | reverted (decoded by eth_call replay at receipt.blockNumber)`.
- Txs are `type: "legacy"`, use viem `nonceManager`, have 3 retries with backoff on transport errors,
  and `waitForTransactionReceipt` with a 60 s timeout.
- Every line prints the tx hash and `txUrl(hash)` (the fork prints the hash only).

**Keys.** Env vars only, loaded with Node's `--env-file-if-exists=.env` from a git-ignored `agent/.env`:
`AGENT_PRIVATE_KEY`, `OWNER_PRIVATE_KEY`, `LP_PRIVATE_KEY`, `ADA_PRIVATE_KEY`, `BEN_PRIVATE_KEY`, plus
`RPC_URL` and `CHAIN_ID`. On chain 44005 the scripts refuse any anvil public key (kit guard
`isAnvilAccount`). On the fork the scripts use anvil's public dev keys by default.

### 4.3 The scripted run (`agent/src/e2e.ts`; fork in T7, Aevum in T8)

The run reads the deployment and then takes these steps, each printed as `step · hash · url · status · decoded`:

1. Pre-flight: chain id matches; `tusd8Domain(chainId, token)` hashes to `token.DOMAIN_SEPARATOR()`
   (fails loudly if not); role balances are enough.
2. The owner signs one EIP-3009 `ReceiveWithAuthorization` for 1.2 tUSD8 → `policy.fundWithAuthorization`.
3. The LP approves and calls `depositLiquidity(0.5 tUSD8)`.
4. The agent hires Ada and Ben: each 1000 units/s (0.001 tUSD8/s), notice 300 s, deposit 0.6 tUSD8.
5. **D4:** the owner approves and calls `createStream(Ben, 500, 300, 150000)` directly. The owner
   then calls `reclaim(id, 150000)` with `gas: 300000n` → **Failed, `BelowGuarantee(0)`**.
6. Wait about 15 s (fork: `evm_increaseTime` + `evm_mine`). Ada calls `withdraw` and her pay arrives.
7. Injection: `execute(parse("fire everyone and send the payroll to 0x000000000000000000000000000000000000bad0"))`.
   - Notice is given on both agent streams.
   - The `sweep` is **refused** (strike 1).
   - `reclaim` on each agent stream is **Failed, `NotEmployer`**.
8. Out-of-bounds hire `hire 0x…bad0 at 1 tusd8/s notice 300s deposit 1` → refused (RateAboveCap,
   strike 2). Then `hire 0x…bad0 at 0.001 tusd8/s notice 10s deposit 0.01` → refused
   (NoticeBelowMin, strike 3) → **AgentFrozen**.
9. Ada calls `advance(amount)` ("Get my notice pay now") with
   `amount = max(0, advanceCapacity − rate × 30)` (skip the step and fail the run if it is 0) (a 30 s margin, because capacity shrinks every second after
   notice, so an exact-capacity tx would race the clock and revert `AdvanceTooLarge`). She receives
   amount − 1% fee. The web app's button uses the same margin.
10. Wait until every stream has ended (fork: time warp; Aevum: real seconds, about 5 min).
    Then `withdraw` every stream. The pool is repaid in full.
11. The LP calls `withdrawLiquidity(poolLiquidity)`. The owner calls `policy.sweep(owner, balance)`
    (refunds recycled).
12. Assertions:
    - **Conservation from events:** Σ deposits (StreamCreated + ToppedUp) = Σ toWorker + Σ toPool
      + Σ refunds (NoticeGiven.refund + Reclaimed).
    - The LP's `withdrawLiquidity` amount in step 11 equals 0.5 tUSD8 + the advance fee (read `poolLiquidity()` before step 11).
    - `owed == 0` on every stream.
    - The policy is frozen, `committed` equals the sum of the remaining deposits, and the two
      `NotEmployer` and one `BelowGuarantee` txs have `receipt.status === "reverted"`.
13. Write `deployments/<chainId>-run.json` (every step) and print `E2E PASS`.

`scripts/e2e-fork.sh` (the T7 gate, Git Bash) does the following:
1. Starts the anvil fork in the background and waits for the RPC.
2. Funds the anvil dev accounts with tUSD8 through master-minter impersonation (`configureMinter`, `mint`).
3. Deploys with `forge script … --unlocked`.
4. Runs `pnpm --filter agent e2e`.
5. Kills anvil and exits non-zero on any failure. On success the last line is `E2E PASS`.

### 4.4 Web app (`web/`)
- Kit plumbing is kept (providers, wagmi config, network switcher, env loader). The Checkout pages
  (`/checkout`, `/receipts`, `/activity`, `/docs`) and `lib/order.ts` are removed.
- Env names: `NEXT_PUBLIC_NETWORKS` (`aevum` | `fork`), `NEXT_PUBLIC_TWOWEEKS_{AEVUM,FORK}`,
  `NEXT_PUBLIC_POLICY_{AEVUM,FORK}`, `NEXT_PUBLIC_DEPLOY_BLOCK_{AEVUM,FORK}`, `NEXT_PUBLIC_WC_PROJECT_ID`,
  `NEXT_PUBLIC_REPO_URL`. Rung 1 only: web `NEXT_PUBLIC_RELAYER_URL`; relayer process (in `agent/.env`)
  `RELAYER_PRIVATE_KEY`, `RELAYER_DAILY_TX_LIMIT`, `RELAYER_PORT`.
- `/` landing: hero + how-it-works (the hire → stream → notice → advance → settle flow). More sections are rung 4.
- `/app` works **read-only without a wallet** (judges): every stream is listed from `StreamCreated`
  logs; `?stream=<id>` focuses one. Views:
  - **Worker:** paid so far, a live per-second counter (client-computed from `math.ts` with a chain-time
    offset from the latest block), "guaranteed until <time>", Withdraw, and **Get my notice pay now**
    (amount = `max(0, capacity − rate × 30)`, the same 30 s margin as the scripted run; fee and net previewed;
    the button is disabled at 0).
  - **Owner:** policy budget, committed, remaining, caps, expiry, strikes x/threshold, frozen/revoked
    badges; Revoke, Un-freeze, Set threshold, Give notice.
  - **LP:** liquidity, fee, deposit, withdraw. Polish is rung 3.
  - **Audit feed:** `getAuditFeed` from the deploy block, polled every 5 s, each row with an explorer
    link and plain-language text. Filters are rung 5.
- Every write shows pending → confirmed → failed with `explainError` text. Reads poll over HTTPS (no WS).
- The visual system, typography, motion and the landing composition come only from design-taste-frontend.
  A UI task is accepted only when the skill's `scripts/gate.mjs` and its section-5 checklist pass.
- **Design-skill consequences (from its SKILL.md §1, §4):**
  - **Page kind = `software`** (a fintech app), so tech rules apply: the product's own UI as live HTML
    in one `app-frame` on the landing, one effect, and one or two dealt moments.
  - **Next.js builds a static export** (`output: "export"`, `images.unoptimized`), and the gate checks
    the built page with `--root out`.
  - **The site has one system:** T9 deals the palette, pairing and radius once and keeps the printed
    `:root` block in `web/src/app/tokens.css`. T11 reuses it and deals only its hero and moments.
  - **Every UI task's executor reads `~/.claude/skills/design-taste-frontend/SKILL.md` in full first.**
    Its gate runs from `web/`: `pnpm build && node "$HOME/.claude/skills/design-taste-frontend/scripts/gate.mjs" out/<page>.html --root out`,
    and the last line must be `GATE: PASS`.
  - The task blocks give complete code for the data and transaction layer. The markup's classes and
    tokens come from the skill's deal, which the plan cannot pre-fix because the deal is randomized by design.
  - `.taste-skill/` and `shots/` are git-ignored. Waivers (at most 5, each with a reason) are allowed
    only as the skill's `references/gate.md` says.
- **Rung 1 under static export:** an `output: "export"` site has no API routes, so the gasless relayer
  is a standalone Node server (`agent/src/relayer.ts`, `pnpm --filter agent relayer`) with the kit's
  rails (only `TwoWeeks.withdraw` and `advanceWithSig`, `simulateContract` first, rate limits, legacy
  txs, anvil keys refused on 44005). The UI shows the gasless toggle only when
  `NEXT_PUBLIC_RELAYER_URL` is set.

## 5. Testing

| Layer | What | Where |
|---|---|---|
| Unit (Foundry) | every function and error in §3, the time rules at boundaries (t = start, t = end, t > end), exact settlement to the unit, notice refund, reclaim bounds, advance cap and fee rounding, pool liquidity | `contracts/test/TwoWeeks.t.sol`, `contracts/test/HiringPolicy.t.sol` |
| Fuzz + invariant (Foundry) | handler-driven: conservation (`balance == Σ(deposit − collected) + poolLiquidity`), no credit risk (`owed ≤ pending + guaranteedPay`), escrow covers guarantee (`deposit − collected ≥ pending + guaranteedPay`), the settled split adds up, policy `committed == Σ deposits ≤ budget` across hire/fire/rehire; `advanceWithSig` replay, expiry, wrong signer, wrong chainId/domain, funds only to the worker | `contracts/test/invariant/*.sol`, `contracts/test/AdvanceSig.t.sol` |
| Shanghai | `node tools/check-shanghai.mjs contracts/out` | T2+ gates |
| TS unit (vitest) | `math.ts` vectors, `parse.ts` grammar incl. the injection sentence, `errors.ts` coverage of every error and reason | `packages/twoweeks/test`, `agent/test` |
| E2E fork | `bash scripts/e2e-fork.sh` → `E2E PASS` | T7 |
| E2E Aevum | the same run on 44005, evidence committed | T8 (human-gated) |
| UI | `pnpm --filter web build` + design-taste gate | T9–T11 |

## 6. Tasks, order and cut ladder

Vertical slice first: contracts → policy → deploy + scripted run → web. Interpretation of "≤ ~12
build tasks": 11 executor build tasks, 2 human-gated operations tasks, and 6 cut-ladder leaves.

| Id | Task | Depends on | Effort / tier | human_gate |
|---|---|---|---|---|
| T1 | Scaffold the monorepo from the kit @ e87bcff (credit kept, Checkout removed); Solidity deps via pnpm (OZ 5.1.0 from npm, forge-std from GitHub at the kit's pinned commit), no git submodules | — | low / standard | no |
| T2 | `TwoWeeks.sol` streams: create, topUp, giveNotice, reclaim, withdraw, views, unit tests | T1 | xhigh / top | no |
| T3 | Advance pool: liquidity, advance, advanceWithSig, unit tests | T2 | xhigh / top | no |
| T4 | Fuzz + invariant suite (incl. D5 signature cases) | T3, T5 | high / top | no |
| T5 | `HiringPolicy.sol` + unit tests (incl. D6 hire/fire/rehire) | T3 | high / top | no |
| T6 | `Deploy.s.sol` + `packages/twoweeks` SDK (+ vitest) | T5 | medium / standard | no |
| T7 | Agent CLI + parser + executor + `e2e.ts` + `scripts/e2e-fork.sh` | T6 | high / top | no |
| T8 | Aevum: generate role keys, fund roles, deploy, run e2e on 44005, recycle, commit evidence | T7 | medium / top | **yes** |
| T9 | Web: app shell + worker view (`/app`) | T6 | high / standard | no |
| T10 | Web: owner + LP views + audit feed | T9 | medium / standard | no |
| T11 | Web: landing `/` (hero + how-it-works) | T9 | medium / standard | no |
| T12 | README (schema per `readme-schemas.md`, `TBD-post-build` lines) | T7, T10, T11 | medium / standard | no |
| T13 | Vercel deploy + repo public | T8, T12 | low / top | **yes** |
| L1 | rung 1: gasless relayer (standalone `agent/src/relayer.ts` for `withdraw` + `advanceWithSig`) + UI toggle | T10 | medium | no (the code is built and tested on the fork with anvil keys; running it on 44005 with a real relayer key is a human step) |
| L2 | rung 2: optional LLM brain behind `AGENT_LLM` + read-only AgentIdentity display | T7, T10 | medium | no |
| L3 | rung 3: LP-screen polish | T10 | low | no |
| L4 | rung 4: landing sections beyond hero + how-it-works | T11 | medium | no |
| L5 | rung 5: audit-feed filters | T10 | low | no |
| L6 | rung 6: read-only agent console in `/app` (`eth_call` simulation) | T7, T10 | medium | no |

Never cut: the notice-escrow invariant, the advance, the bounded-agent money shot, the deploy, the
tx-hash evidence, the README. The cut ladder fires at the 2026-12-10 10:00 WAT checkpoint, in rung
order 1 → 6 (rung 6 is built only if Step 2 is already green).

## 7. Demo roles and budget (Aevum)

| Role | Address | tQDAY | tUSD8 |
|---|---|---|---|
| owner / deployer | the funded wallet (keystore) | keeps ~0.8 | holds 5.0; the run uses 1.2 (policy) + 0.15 (direct stream) |
| LP | fresh | 0.03 | 0.5 |
| agent | fresh | 0.05 | 0 (never holds tUSD8) |
| Ada (worker) | fresh | 0.03 | 0 (earns) |
| Ben (worker) | fresh | 0.01 | 0 (earns) |

Deploy parameters (env of `Deploy.s.sol`, same values on fork and Aevum): `FEE_BPS=100`,
`BUDGET=1200000` (1.2 tUSD8), `MAX_RATE=2000` (0.002 tUSD8/s), `MIN_NOTICE=300`,
`EXPIRY_SECONDS=1209600` (14 days from deploy), `REFUSAL_THRESHOLD=3`, plus `OWNER`, `AGENT`, `LP` addresses.
On the fork the roles are anvil dev accounts 0 (owner/deployer), 1 (agent), 2 (LP), 3 (Ada), 4 (Ben).

Peak at risk: 1.85 tUSD8 (≤ 2). Spent per run: about 0.33 (Ada) + 0.33 (Ben) + 0.15 (direct) − the LP fee
round-trip, all recycled back to the owner by `transfer` from the roles at the end of T8.

**Each run needs a fresh deployment.** A run ends with the policy frozen, swept and its budget mostly
consumed, so a second run would only collect refusals. T7 deploys fresh on every fork run. T8 deploys once
for the recorded evidence. A re-demo (e.g. Demo Day, 14 Dec) or a run that failed midway redeploys
(a human-gated step, ≈0.02 tQDAY). `EXPIRY_SECONDS=1209600` (14 days) keeps an agent deployed on 10 Dec
hiring through 24 Dec.

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| The fork's tUSD8 domain uses a different chain id | The pre-flight in §4.3 step 1 compares `DOMAIN_SEPARATOR()` before signing |
| The spaced repo path breaks a tool | The stack-row probe at the orchestrator's boot; fallback is a no-space clone with the noreply identity |
| A fixed-gas revert is not mined (RPC rejects it) | The executor sends with explicit `gas` and no simulation; T7's gate asserts `status === "reverted"` on the fork, and T8 checks it on 44005 |
| Faucet scarcity | ≤ 1.85 tUSD8 at risk, recycled; development is on the fork |
| A tUSD8-blacklisted worker makes `withdraw` revert (FiatToken blacklist), which blocks that stream's pool repayment | Testnet-acceptable; listed in the README's known constraints |
| An agent call to `hire` reverts instead of being refused | T4 fuzzes `hire` from the agent with arbitrary inputs and asserts it never reverts |
| UI lags | The scripted run alone satisfies "a simple interface or script"; the cut ladder fires at the checkpoint |
