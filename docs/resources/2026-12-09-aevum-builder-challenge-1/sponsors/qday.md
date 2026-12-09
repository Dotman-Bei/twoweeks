# Sponsor: QDay (the only sponsor)

QDay is the host and only sponsor. Prizes are $800 / $500 / $200 USDT on one leaderboard. This file
is the overview. The feasibility detail is split across three files:

| File | Covers |
|---|---|
| [`qday-chain.md`](qday-chain.md) | Aevum testnet config, RPC/explorer limits (live-probed), tUSD8 (permit, EIP-3009), faucet rules, explorer API |
| [`qday-starter-kit.md`](qday-starter-kit.md) | `aevum-starter-kit` in full: README sections, `Checkout.sol` signatures, `packages/aevum`, gasless relayer, make-free commands |
| [`qday-aa-identity-pqc.md`](qday-aa-identity-pqc.md) | ERC-4337 stack (live bundler, EntryPoint, Kernel), paymaster, ERC-8004 identity registry, `qday-pqc-sdk`, x402 |

## What QDay rewards (from the page, criteria and docs)

- **Practical stablecoin payment apps on Aevum, using tUSD8, end to end**, with **verifiable on-chain
  activity** (event.md: Introduction + criterion 2). "Judging counts activity on Aevum" (starter kit).
- **Agentic payments with safety controls.** The tags are "AI, Stablecoin, Payments, Post-Quantum".
  Criteria 4b, 5a and 7 name autonomous agents, agentic payment primitives, smart accounts, scoped
  session keys, spending limits, identity primitives, least privilege, session expiration, spend
  caps, prompt-injection defense, instant revocation and on-chain audit trails.
- **Documentation depth** (criterion 3): README flowcharts, env vars, testnet addresses, API
  examples, known constraints, roadmap.
- **Mainnet path** (criterion 6). QDay's mainnet launch is "in February" (event page). Docs put
  Phase 1.5 features (4337, x402, ERC-8004) on mainnet in Q1 2027.

## Positioning (docs, shallow)

- QDay: "a post-quantum, EVM-compatible network" for "decentralized applications, autonomous agents,
  and programmable payments" (DoraHacks About). Built as an L2 on Polygon CDK (cdk-erigon), settling to
  the lattice-based Abelian L1 (wiki whitepaper, `qday-wiki/guide/handbook/qday-whitepaper`).
- Phases (wiki `knowledge/technical/02-system-architecture/14-architecture-evolution`):
  **Phase 1.5** "Agentic Payment Network" (modular CDK, x402 facilitator, stablecoin paymaster; "live
  on the Aevum testnet (2026 Q3)"). **Phase 2**: ML-DSA-65 native accounts and PQ precompiles
  (Aevum testnet 2027 Q2; mainnet 2027 Q4).
- Accounts today are standard ECDSA: "Accounts on QDAY still use standard ECDSA today — ML-DSA-65
  accounts, post-quantum precompiles and hybrid signatures arrive in Phase 2" (wiki `01-introduction.md`).
- Planned SDK: `@qday-io/sdk` / `@qday-io/cli`: "launch in Q1 2027 and are not yet published on npm"
  (wiki ERC-4337 page). **Don't plan on them.**
- Whitepaper, staking, bridge and swap (a Uniswap v3 fork, `qday-io/uniswap-v3`) were left shallow
  on purpose. Wiki sources: `guide/handbook/{qday-whitepaper,user-guide/*}`.

## Doc links

- Event: https://dorahacks.io/hackathon/qday/detail
- Starter kit: https://github.com/qday-io/aevum-starter-kit (commit `e87bcff`, 2026-11-20)
- Docs site: https://community.qday.io/guide/ (Docusaurus. Read from its source repo `qday-io/qday-wiki` @ 2026-11-18, not from the rendered site)
- Whitepaper: https://community.qday.io/guide/qday-whitepaper.html (source: `qday-wiki/guide/handbook/qday-whitepaper/index.md`)
- Faucet: https://faucet.qday.info · Explorer: https://explorer-test.qday.info · RPC: https://rpc-test.qday.info
- Discord (gated, not joined): https://discord.gg/bYPhjmrSfK. Builder Challenge support is "Monday to Friday, 10:00 to 18:00 HKT" (kit FAQ).
- Email seen in a participant Q&A post: support@qday.io (secondary, unverified)

## qday-io GitHub org: what each repo is (2026-12-09)

| Repo | Lang | Last push | What it is / relevance |
|---|---|---|---|
| aevum-starter-kit | TS | 2026-12-01 | **The** challenge kit, see `qday-starter-kit.md` |
| qday-bundler | Rust | 2026-09-30 | ERC-4337 bundler, fork of alchemy `rundler`, with an Aevum chain spec. **Live at `https://bundler.qday.info`** (probed) |
| alto | TS | 2026-06-12 | Fork of pimlico Alto bundler; generic configs only, no Aevum config found |
| demo-paymaster | TS | 2026-06-25 | Vite demo of a USD8 paymaster, **configured for Polygon Amoy, not Aevum** (its `.env`: Amoy RPC, Amoy USD8 `0xa9f9…B0fe`, paymaster `0x8B91…E156`) |
| kernel | Solidity | 2026-10-06 | Fork of ZeroDev Kernel (smart account). No Aevum deployment records in the repo; canonical Kernel v3.1 factory **is** on Aevum (probed) |
| qday-pqc-sdk | Go | 2026-12-05 | PQ sign/verify via liboqs (CGO), off-chain only. See `qday-aa-identity-pqc.md` |
| qday-wiki | MDX | 2026-11-18 | Source of community.qday.io docs |
| qday-dev-skills | Shell | 2026-09-28 | A fork of a third-party, general-purpose agent-skills repo ("Skills For Real Engineers"). **Not QDay-specific**, no chain facts |
| qday-indexer-cryp, qday-cdk-erigon, qday-cdk, qday-zkevm-*, qday-da-node, qday-anchor-relay, qday-abel-bridge-*, qday-agglayer-contracts, qday-explorer-*, uniswap-v3, … | — | — | Chain infrastructure. Out of scope (shallow) |
