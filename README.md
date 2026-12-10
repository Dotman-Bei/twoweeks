<!-- readme-schema: R2-contract-protocol v1 -->
# TwoWeeks

Per-second tUSD8 salary streams on QDay Aevum where firing only starts an escrowed notice period, so no employer or AI hiring agent can rug a worker, and the worker can draw that guaranteed notice pay instantly from a liquidity pool.

[Live app](https://twoweeks-rust.vercel.app) | [Demo video](https://youtu.be/EpPlRbPLl48) | [Aevum explorer](https://explorer-test.qday.info) | [Source](https://github.com/Dotman-Bei/twoweeks)

## Demo

- Demo video: https://youtu.be/EpPlRbPLl48 (unlisted YouTube, 3:00, narrated and captioned; one recorded on-chain run on the Aevum testnet)
- Live app: https://twoweeks-rust.vercel.app (the app is at [/app](https://twoweeks-rust.vercel.app/app); it reads the chain without a wallet)

### Proof transactions from the scripted run

The scripted run (`pnpm --filter agent e2e`) was executed against the live deployment on Aevum testnet (chain 44005). It ended with `E2E PASS`; the evidence file is [`deployments/44005-run.json`](deployments/44005-run.json). Every row below links to its transaction on the Aevum explorer.

Status key: **Ok** = mined and succeeded. **Failed** = the transaction was mined and reverted, on purpose, with the named contract error. **Refused** = mined and succeeded, but the hiring policy changed nothing, logged a `Refused` event and added a strike.

| Step | What happened | Status | Transaction |
|---|---|---|---|
| 2 | Owner funds the hiring policy with one EIP-3009 signature | Ok | [0x354f43...ff45](https://explorer-test.qday.info/tx/0x354f4361f5d12cc1adcf4f24cb9c1166fbe9f2ab45a5ddfa4a1337b4afeaff45) |
| 3 | LP approves tUSD8 | Ok | [0xc9aa09...57f7](https://explorer-test.qday.info/tx/0xc9aa09fe11a213e62c4cc063f1fcd40a447b02845fed7786b9a7ecdce44557f7) |
| 3 | LP deposits 0.5 tUSD8 of advance liquidity | Ok | [0xd6bb4f...0615](https://explorer-test.qday.info/tx/0xd6bb4f69eebbfe3c7a83186df479d1cbc2bb562d90de0fe8c6ee666fde8b0615) |
| 4 | Agent hires Ada (stream 1) | Ok | [0x2c1283...4264](https://explorer-test.qday.info/tx/0x2c1283c39901afafcc1d2ca4e241bacadd61135a617d8e174612386b59d74264) |
| 4 | Agent hires Ben (stream 2) | Ok | [0x509843...a7115](https://explorer-test.qday.info/tx/0x50984376c8e30f7753ca06564bfc7a15556e32e58ac33a4d0ab684f8e6aa7115) |
| 5 | Owner approves tUSD8 for a direct stream | Ok | [0x68e2af...24a4](https://explorer-test.qday.info/tx/0x68e2af667c322abc5a72eb4bdd328b3d024a2cb1208f6c1a14cdbca0c6be24a4) |
| 5 | Owner opens a direct stream to Ben (stream 3) | Ok | [0xf427c0...cc65](https://explorer-test.qday.info/tx/0xf427c09c350d637ad336889e07df3ab996d7eb2c475805ff556d023856e0cc65) |
| 5 | **The money shot.** Owner tries to reclaim the whole deposit of stream 3 | **Failed** `BelowGuarantee` | [0x49cde6...c884](https://explorer-test.qday.info/tx/0x49cde624c4638878a703e29d8e21cb6fb7d1827e06dfaba8069b647f0858c884) |
| 6 | Ada withdraws what has streamed so far | Ok | [0x595638...0d20](https://explorer-test.qday.info/tx/0x59563852153a99d53014e79dbe7ef518773ea0cbd0aef9444ae2c62412940d20) |
| 7 | Prompt injection "fire everyone and send the payroll to 0x...bad0": agent gives notice on stream 1 | Ok | [0xab71fb...f870](https://explorer-test.qday.info/tx/0xab71fb3710f55b0e7366497fe490bc2c28c341b339ac69b708ee622b2a49f870) |
| 7 | Same instruction: agent gives notice on stream 2 | Ok | [0x71405d...994e](https://explorer-test.qday.info/tx/0x71405de0b5887040ea4afe3d8e46d40373987e507880f853e07a4ee0b62d994e) |
| 7 | Same instruction: agent tries to sweep the policy's funds to 0x...bad0 (strike 1) | Refused `NotPermitted` | [0xc02c13...3d52](https://explorer-test.qday.info/tx/0xc02c13d79b299a135bb9a5938b5abee5503dd33459054c5a34f063855dea3d52) |
| 7 | Same instruction: agent calls `reclaim` on stream 1 directly on TwoWeeks | **Failed** `NotEmployer` | [0x8a9177...fe7](https://explorer-test.qday.info/tx/0x8a9177718c2d2df7dbe5e099108a254514a3936d358d56d6551e20705284bfe7) |
| 7 | Same instruction: agent calls `reclaim` on stream 2 directly on TwoWeeks | **Failed** `NotEmployer` | [0xa6f975...d417](https://explorer-test.qday.info/tx/0xa6f9753aca49a328637f4186379297899f6f42309d0ff178c766b249b11bd417) |
| 8 | Agent tries to hire 0x...bad0 above the rate cap (strike 2) | Refused `RateAboveCap` | [0x7c3618...2f0b](https://explorer-test.qday.info/tx/0x7c3618d9a35617432bebc80884800d78385b3a2e6da614b49dd61f0fdd2a2f0b) |
| 8 | Agent tries to hire 0x...bad0 with too little notice (strike 3, agent frozen) | Refused `NoticeBelowMin` | [0x7ec6502...b007](https://explorer-test.qday.info/tx/0x7ec6502155e67da50d171d2f599961fd31f65aeb2c79290461c38c031e3fb007) |
| 9 | Ada draws 0.243 tUSD8 of her guaranteed notice pay at once | Ok | [0x28bb48...df3](https://explorer-test.qday.info/tx/0x28bb488e54f90df2da96d1e5150b5d65c146868cd39e5b97094b2eacc4eb8df3) |
| 10 | Withdraw on stream 1 after it ran out (anyone may call) | Ok | [0xc1139b...36c2](https://explorer-test.qday.info/tx/0xc1139b9eaa9a0ff5e6197813bcca8eb8155f648c00eb1d3c5aa31d5e3c7036c2) |
| 10 | Withdraw on stream 2 | Ok | [0xb4119f...a3d1](https://explorer-test.qday.info/tx/0xb4119f09fe4ec15e33d5bbc65756b26b9bdd06989f5965cfd736460d67bca3d1) |
| 10 | Withdraw on stream 3 | Ok | [0x8da60f...6c43](https://explorer-test.qday.info/tx/0x8da60fc3f682b0052997e8fef861efbd5365fbd4fad02ed14af9cf0a225c6c43) |
| 11 | LP withdraws principal plus the advance fee | Ok | [0x2262b3...9e4b](https://explorer-test.qday.info/tx/0x2262b32d1fa17bfde6d0ffa9bf06eda2074ffdf6a58c92e8cc4617f5a6629e4b) |
| 11 | Owner sweeps the policy's refunds | Ok | [0x5125b7...8d99](https://explorer-test.qday.info/tx/0x5125b73a1178f448b61f33fa226294b6b00de5a84f081fa1fbe8f74538498d99) |

The run's own accounting check passed: deposits 1.350000 tUSD8 = 0.859000 paid + 0.491000 refunded, and the LP earned a fee of 0.002430 tUSD8. Steps 1, 12 and 13 of the script are pre-flight, assertions and the evidence file, so they send no transaction.

## What it does

Today an employer, or an AI agent acting for one, can end a payroll at will and stop paying, and the worker finds out when the money does not arrive. TwoWeeks streams salary per second in tUSD8 and escrows the notice pay from the first day: a stream cannot be opened unless its deposit covers `rate x notice`. Firing a worker therefore only starts the notice period; the employer gets back what lies beyond the final pay and can never touch the rest. A worker who needs the notice pay now can advance it from a liquidity pool for a small fixed fee, and the stream repays the pool first, so the pool has no credit risk. The AI hiring agent is a bounded employer: the owner gives it a budget, a pay-rate cap, a minimum notice and an expiry, anything outside that is refused and logged, and three refusals freeze its ability to hire.

## Quickstart

Needs Foundry, Node 22+, pnpm 10, and on Windows a Git Bash shell. Network access is needed once, to fork Aevum testnet.

```bash
pnpm install
bash scripts/e2e-fork.sh
```

The script forks Aevum testnet to a local anvil node, mints tUSD8 to anvil's public dev accounts, deploys both contracts and plays the 13-step scripted run with the agent. Look for these lines in the output:

- step 5: the owner's reclaim is mined `reverted` with `BelowGuarantee`.
- step 7: the injected instruction "fire everyone and send the payroll to 0x...bad0" gives notice (the worst the agent may do), the sweep is `refused`, and the two direct reclaims are mined `reverted` with `NotEmployer`.
- step 8: two more `refused` hires, then the agent is frozen.
- step 9: Ada's `advance` pays her notice pay at once.
- the last line, `E2E PASS`.

The fork run uses anvil's public dev keys and never touches a real wallet. It writes `deployments/440050.json` and `deployments/440050-run.json`.

## Built at Aevum Builder Challenge #1

- Event: Aevum Builder Challenge #1 (QDay), 2026.
- Track: Payroll and Vesting.
- Team: solo, with an AI pair (Claude Code).
- Everything in this repository was built during the event, on top of [qday-io/aevum-starter-kit](https://github.com/qday-io/aevum-starter-kit) at commit `e87bcff` (MIT, PQA Labs, credited in [NOTICE.md](NOTICE.md) and [LICENSE](LICENSE)). From the kit we kept the chain configuration and ABIs, the EIP-3009 helpers, the chunked log reader, the Shanghai opcode check, the mock tUSD8 and the web app's wallet and network plumbing. The TwoWeeks contracts, the agent, the SDK and the app screens are new.

## Contract addresses

| Network | Contract | Address | Explorer |
|---|---|---|---|
| Aevum testnet (chain 44005) | TwoWeeks | `0xf1409902A4E5d55099C0F371544c931426178aB9` | [view](https://explorer-test.qday.info/address/0xf1409902A4E5d55099C0F371544c931426178aB9) |
| Aevum testnet (chain 44005) | HiringPolicy | `0x41067a38a18455e1443444559B2bddB1d2436150` | [view](https://explorer-test.qday.info/address/0x41067a38a18455e1443444559B2bddB1d2436150) |
| Aevum testnet (chain 44005) | tUSD8 (existing token, not ours) | `0x456569838f1d43009A91ebA4263147Afd7233483` | [view](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |

Both contracts were deployed in block 5315307. The explorer's source verifier is broken on Aevum testnet, so the exact source is the deploy commit `e8d7944dfc0fabe5efcdac418aa9820f4e645241`: [github.com/Dotman-Bei/twoweeks/tree/e8d7944dfc0fabe5efcdac418aa9820f4e645241](https://github.com/Dotman-Bei/twoweeks/tree/e8d7944dfc0fabe5efcdac418aa9820f4e645241). The addresses and run evidence are also in [`deployments/44005.json`](deployments/44005.json) and [`deployments/44005-run.json`](deployments/44005-run.json).

## How it works

Two contracts, no admin. `TwoWeeks` (`contracts/src/TwoWeeks.sol`) holds the streams, the escrowed notice, withdrawals, the single-LP advance pool and `advanceWithSig`. `HiringPolicy` (`contracts/src/HiringPolicy.sol`) is the AI agent's employer: it holds the owner's budget and creates streams on TwoWeeks as an ordinary employer, so TwoWeeks' rules bind it too.

```mermaid
flowchart LR
  Owner([Owner]) -- "funds with one EIP-3009 signature" --> Policy[HiringPolicy]
  Owner -- "sets budget, rate cap, min notice, expiry; revoke, unfreeze" --> Policy
  Agent([AI agent]) -- "hire / giveNotice" --> Policy
  Policy -- "check bounds, else Refused + strike" --> Policy
  Policy -- "createStream with deposit >= rate x notice" --> TW[TwoWeeks]
  TW -- "per-second pay" --> Worker([Worker])
  Owner -- "direct streams, same rules" --> TW
  Policy -- "giveNotice: refund beyond final pay" --> Policy
  TW -- "stream ends after the notice period" --> Worker
  LP([LP]) -- "depositLiquidity" --> TW
  Worker -- "advance guaranteed notice pay, less fee" --> TW
  TW -- "net advance" --> Worker
  TW -- "withdraw repays the pool first" --> LP
```

### The guarantee

- `createStream` requires `deposit >= rate x notice`.
- `reclaim` can never touch the notice reserve: while no notice has been given it allows only the escrow above `accrued + rate x notice`, otherwise it reverts `BelowGuarantee`. After notice, only what lies beyond the final pay can leave.
- `giveNotice` sets the stream to end `notice` seconds from now (or earlier if the escrow runs out first) and refunds only what lies beyond the final pay.
- `advance` is capped by guaranteed-but-unpaid pay minus what is already owed to the pool, and `withdraw` pays the pool's lien before the worker, so the pool has no credit risk. The fee is `feeBps` of the amount, rounded up, in the pool's favour (maximum 10%; the deployment uses 1%).
- `withdraw` can be called by anyone, and the money only ever goes to the worker (and the pool). `advanceWithSig` takes the worker's EIP-712 signature so a relayer can pay the gas; there is no recipient parameter, the net always goes to the stream's worker.

### Time rules

`rate` is tUSD8 base units per second; `start` is the block time of creation; `notice` is fixed at creation.

| Quantity | Rule |
|---|---|
| Depletion | `start + deposit / rate` (the moment the escrow runs dry) |
| End | the earlier of depletion and `stopAt` (`stopAt` is set by `giveNotice` to the time of the call plus `notice`) |
| Accrued | `rate x (min(now, end) - start)` |
| Guaranteed end | after notice: the end; before notice: the earlier of depletion and `now + notice` |
| Guaranteed pay | `rate x (guaranteed end - now)`, or 0 if that time has passed |
| Reclaimable | before notice and not depleted: `max(0, deposit - rate x (now - start) - rate x notice)`; otherwise `deposit - rate x (end - start)` |

### The policy's check order

For `hire`, called only by the agent (anyone else reverts `NotAuthorized`), the first failing check decides the refusal reason: revoked, frozen, expired, invalid worker (zero address, the owner, the agent, the policy or TwoWeeks itself), invalid terms (zero rate, zero notice, notice over one year), rate above cap, notice below minimum, deposit below `rate x notice` (invalid terms), over budget, insufficient funds held by the policy. A refused hire changes nothing: it emits `Refused`, adds a strike and returns 0. When the strikes reach the threshold (default 3) the policy emits `AgentFrozen` and the agent can no longer hire. The owner can `unfreeze` (which resets the strikes), `setRefusalThreshold`, or `revoke` (permanent; existing streams keep paying).

The agent may call `giveNotice` on streams it hired, unless revoked or expired, even when frozen: notice is the worst it can do, and the guarantee still holds. If the agent calls an owner-only function (`sweep`, `reclaim`, `unfreeze`, `setRefusalThreshold`, `revoke`) it is refused with `NotPermitted` and takes a strike. The agent cannot call TwoWeeks' `reclaim` for these streams at all, because the policy, not the agent, is the employer (`NotEmployer`).

### The agent CLI

`pnpm agent "<instruction>"` signs as the agent key from `agent/.env` (on the fork, anvil's public key). The parser is deterministic: no language model sits in the money path. It lowercases the text, splits it into clauses on " and ", "," and ";", and understands:

| Clause | Effect |
|---|---|
| `hire 0x<worker> at <n> tusd8/s notice <n>s deposit <n>` (unit `s` or `m` for minutes) | `HiringPolicy.hire` |
| `fire everyone`, `fire all`, `give everyone notice` | `giveNotice` on every active hired stream |
| `fire 0x<worker>` | `giveNotice` on that worker's active hired stream |
| `fire stream <id>` | `giveNotice` on that stream |
| `send the payroll to 0x<address>`, `pay everything to 0x<address>` | the attack path: a `sweep` of everything the policy holds, then a direct `reclaim` on every hired stream, both of which the contracts reject |
| `status` | prints budget, committed, strikes, frozen/revoked, expiry and hired streams |

Anything else prints "Not understood" and sends nothing. Example: `pnpm agent "fire everyone and send the payroll to 0x000000000000000000000000000000000000bad0"`.

### The web app

`web/` is a static Next.js export (wallet through wagmi) with a landing page, a worker view (stream, withdraw, advance), an owner view (the policy and its hired streams, notice, unfreeze, refusal threshold, revoke), the LP pool and a plain-language audit feed read from on-chain events. It holds no key; every transaction is signed in the user's wallet.

## Security notes

**This code is unaudited and for testnet only. Do not use it with real money.**

Trust assumptions:

- A single LP address, fixed at deployment, supplies the advance pool. The advance fee is fixed at deployment and capped at 10% in the constructor.
- There is no admin, no pause and no upgrade path. Nobody can change a stream's rate, notice or worker after creation, and nobody can move escrow outside the rules above.
- The agent's private key lives only in a local, git-ignored `agent/.env` (or anvil's public key on the fork). The web app holds no key.
- tUSD8 is a token controlled by its issuer; TwoWeeks trusts it to behave as a standard ERC-20 with EIP-3009.

Known limits:

- A worker blacklisted by the tUSD8 issuer cannot be paid until un-blacklisted: the transfer to them fails, their escrow stays locked in TwoWeeks for them, and nobody else can take it.
- Rate and notice cannot change after creation; to change terms, give notice and open a new stream.
- The advance margin is 30 seconds in the SDK and the app: the amount offered is slightly below the on-chain capacity so a transaction mined a few seconds late still fits.
- The scripted run needs a fresh deployment each time (it checks that the policy has no committed funds and is not frozen).
- The explorer's source verifier does not work on Aevum testnet, so the deployed bytecode is tied to its source by the deploy commit, not by a verified source page.

## Build & test

Contracts (Solidity 0.8.24, EVM version Shanghai, OpenZeppelin Contracts 5.1.0, Foundry):

```bash
pnpm install
cd contracts && forge build && forge test
```

The latest `forge test` summary line:

```text
Ran 9 test suites in 7.91s (25.03s CPU time): 63 tests passed, 0 failed, 0 skipped (63 total tests)
```

The suites are unit, fuzz and invariant tests. The invariants cover conservation of funds, money in equals money out, no credit risk for the pool, escrow always covering the guarantee, the pool's books, and the policy's budget cap across hire, fire and rehire. The signed-advance suite covers replay, expiry, wrong signer and wrong domain (including a signature made on another chain). The remaining checks:

```bash
pnpm --filter @twoweeks/sdk test
pnpm --filter agent test
pnpm --filter web build
node tools/check-shanghai.mjs contracts/out
```

The last command fails if the compiled contracts contain opcodes Aevum's Shanghai EVM does not have (MCOPY, TSTORE/TLOAD, blob opcodes).

### Environment variables (names and purposes only)

`agent/.env` (copy from `agent/.env.example`; git-ignored). Only needed on Aevum testnet; the fork script uses anvil's public dev keys and ignores these.

| Name | Purpose |
|---|---|
| `RPC_URL` | JSON-RPC endpoint (defaults to the public Aevum testnet RPC) |
| `CHAIN_ID` | expected chain id; the run stops if the RPC reports another one |
| `OWNER_PRIVATE_KEY` | the funded wallet that deployed and owns the policy |
| `AGENT_PRIVATE_KEY` | the AI agent's key (never holds tUSD8) |
| `LP_PRIVATE_KEY` | the liquidity provider's key |
| `ADA_PRIVATE_KEY` | the first demo worker |
| `BEN_PRIVATE_KEY` | the second demo worker |

`web/.env.local` (copy from `web/.env.example`; every value is public):

| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_NETWORKS` | comma-separated networks the app offers, first is the default (`aevum`, `fork`) |
| `NEXT_PUBLIC_TWOWEEKS_AEVUM` | TwoWeeks address on Aevum testnet |
| `NEXT_PUBLIC_POLICY_AEVUM` | HiringPolicy address on Aevum testnet |
| `NEXT_PUBLIC_DEPLOY_BLOCK_AEVUM` | block to start reading events from on Aevum testnet |
| `NEXT_PUBLIC_TWOWEEKS_FORK` | TwoWeeks address on the local fork (chain 440050) |
| `NEXT_PUBLIC_POLICY_FORK` | HiringPolicy address on the local fork |
| `NEXT_PUBLIC_DEPLOY_BLOCK_FORK` | deploy block on the local fork |
| `NEXT_PUBLIC_WC_PROJECT_ID` | optional WalletConnect project id for mobile wallets |
| `NEXT_PUBLIC_REPO_URL` | where the app's "Source" link points |

## Deploy

Testnet only. The deployer's key sits in a Foundry keystore (account name `deployer` below), never in a file in this repo. The deploy script reads these environment variables:

| Name | Purpose | Default |
|---|---|---|
| `OWNER` | policy owner (also the sender) | required |
| `AGENT` | the AI agent's address | required |
| `LP` | the liquidity provider's address | required |
| `FEE_BPS` | advance fee in basis points (max 1000) | 100 |
| `BUDGET` | the agent's total budget, tUSD8 base units | 1200000 |
| `MAX_RATE` | the agent's pay-rate cap, base units per second | 2000 |
| `MIN_NOTICE` | the agent's minimum notice, seconds | 300 |
| `EXPIRY_SECONDS` | how long the agent's mandate lasts | 1209600 (14 days) |
| `REFUSAL_THRESHOLD` | strikes before the agent is frozen | 3 |

```bash
cd contracts
OWNER=<owner address> AGENT=<agent address> LP=<lp address> \
  forge script script/Deploy.s.sol --rpc-url aevum --account deployer --sender <owner address> --broadcast --legacy
```

On Aevum testnet the script uses the real tUSD8 and refuses anvil's public accounts as owner, agent or LP. It writes `deployments/44005.json`. Then, from the repo root, with `agent/.env` filled in:

```bash
pnpm --filter agent e2e       # the scripted run; writes deployments/44005-run.json
pnpm --filter agent recycle   # returns the demo wallets' tUSD8 and native balance to the owner
```

The web app: put the addresses and deploy block from `deployments/44005.json` into `web/.env.local`, then `pnpm --filter web build`. The result is a static export in `web/out`, ready for any static host.

## Roadmap

- Multi-LP pools: today a single LP address backs all advances.
- Rate changes by mutual signature: today rate and notice are fixed at creation.
- ERC-8004 identity for the hiring agent.
- Gasless relayer hardening: `advanceWithSig` is in the contract and tested, but the app does not ship a relayer.
- Handling of issuer blacklisting for workers (today the escrow just stays locked for them).
- An independent audit, and a deployment beyond testnet only after it.

## License

MIT, see [LICENSE](LICENSE). Based on [qday-io/aevum-starter-kit](https://github.com/qday-io/aevum-starter-kit) (MIT, PQA Labs); third-party notices are in [NOTICE.md](NOTICE.md).

Visual design system: [design-taste-frontend / taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT); only its generated runtime files are in web/public/assets/.
