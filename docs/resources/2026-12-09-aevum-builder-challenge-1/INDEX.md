# Resource pack: Aevum Builder Challenge #1 (QDay)

Extracted 2026-12-09 by the Step 0a resource-extractor (Opus 5.5, effort high) for the downstream
pipeline (idea-forge → architect). **Deadline: 2026-12-11 08:00 UTC.** The campaign tollgate is at
`docs/tollgate/2026-12-09-tollgate.md`.

## Contents

| File | What |
|---|---|
| [event.md](event.md) | Deadline, timeline, prizes, eligibility, submission format + DoraHacks form fields, **7 judging criteria verbatim (no weights published)** |
| [tracks.md](tracks.md) | The **8 tracks** (hidden tab, but each BUIDL picks one; no per-track prizes), minimum bars, criteria clusters |
| [sponsors/qday.md](sponsors/qday.md) | QDay overview, what they reward, org repo map |
| [sponsors/qday-chain.md](sponsors/qday-chain.md) | Aevum config, live-probed RPC/explorer limits, tUSD8, **faucet gates** |
| [sponsors/qday-starter-kit.md](sponsors/qday-starter-kit.md) | aevum-starter-kit in full, `Checkout.sol` signatures, relayer, make-free commands |
| [sponsors/qday-aa-identity-pqc.md](sponsors/qday-aa-identity-pqc.md) | **What's live:** 4337 bundler/EntryPoint/Kernel, paymaster, ERC-8004, PQC SDK, x402 |
| [prior-art.md](prior-art.md) | All 114 submitted builds + theme tally |

## Headline facts for idea-forge and the architect

1. **No numeric judging weights.** There are 7 criteria with 2 sub-points each, quoted verbatim in `event.md`.
2. **Tracks exist** (8, one per BUIDL) even though the page hides them. There is one prize leaderboard.
3. **The ERC-4337 bundler is LIVE but unsupported.** `https://bundler.qday.info`, EntryPoint v0.7 `0x0000000071727De22E5E9d8BAf0edAc6f37da032`, Kernel v3.1 factory + ECDSA validator on chain. The kit FAQ: "no officially supported bundler or paymaster". **No Aevum paymaster address** exists anywhere.
4. **ERC-8004:** officially a Q1 2027 mainnet item. There is an undocumented team-deployed `AgentIdentity` ERC-721 at `0xF45E7f39Caba1d2055f613970575a7e7069636Be`. No reputation registry was found.
5. **PQ is off-chain only** until Phase 2 (2027 Q2 on testnet). `qday-pqc-sdk` is Go + CGO + liboqs, with no Windows path and no Go on this machine.
6. **Faucet scarcity is the operational risk.** The web tUSD8 faucet needs a mainnet ETH/USDT/USDC balance (1 tUSD8/day). Discord gives 5 tUSD8 once and reportedly needs a 30-day-old account.
7. **The field is crowded** with agent-allowance vaults (~35+) and exact-amount invoices (~20+). Criterion 4 penalizes being derivative of existing submissions.
8. **Gotchas:** Shanghai EVM, `getLogs` max range 1000, no WebSocket, explorer verification broken, legacy txs.

## Provenance

| # | Source | URL | Fetched | Tool | Primary? | Confidence / gaps |
|---|---|---|---|---|---|---|
| 1 | DoraHacks detail page | https://dorahacks.io/hackathon/qday/detail | 2026-12-09 | Chrome `get_page_text` | primary | High. Full page text. WAF blocks plain fetch |
| 2 | DoraHacks hackathon API | https://dorahacks.io/api/v1/hub/hackathons/qday | 2026-12-09 | Chrome in-page `fetch` (read-only GET) | primary | High. Tracks, timeline epochs, form flags, registration questions |
| 3 | DoraHacks builds API | https://dorahacks.io/api/v1/hub/hackathons/2442/buidls?page=1..5&page_size=24 | 2026-12-09 | Chrome in-page `fetch` | primary | High. 114 rows. Count may grow before the deadline |
| 4 | DoraHacks Announcements tab | https://dorahacks.io/hackathon/qday/announcements | 2026-12-09 | Chrome | primary | High: **empty** |
| 5 | DoraHacks Q&A tab | https://dorahacks.io/hackathon/qday/qa | 2026-12-09 | Chrome | secondary (participant posts) | Medium. First 10 posts only ("View More" not expanded); no organizer replies visible |
| 6 | DoraHacks submit form | — | — | not opened | — | **Gap.** Opening it may create a draft. Fields inferred from BUIDL records + API flags |
| 7 | aevum-starter-kit | https://github.com/qday-io/aevum-starter-kit @ `e87bcff` | 2026-12-09 | `git clone --depth 1` (read only, nothing executed) | primary | High. README, contracts, packages, relayer, Makefile, env examples |
| 8 | qday-bundler | https://github.com/qday-io/qday-bundler | 2026-12-09 | git clone | primary | High. Chain spec + server compose |
| 9 | alto | https://github.com/qday-io/alto | 2026-12-09 | git clone + grep | primary | Medium. No Aevum config found |
| 10 | demo-paymaster | https://github.com/qday-io/demo-paymaster | 2026-12-09 | git clone | primary | High that it targets Polygon Amoy. README is the Vite template |
| 11 | kernel | https://github.com/qday-io/kernel | 2026-12-09 | git clone + grep | primary | Medium. No QDay deployment records |
| 12 | qday-pqc-sdk | https://github.com/qday-io/qday-pqc-sdk | 2026-12-09 | git clone | primary | High. README + go.mod. No LICENSE file |
| 13 | qday-wiki (docs source) | https://github.com/qday-io/qday-wiki @ 2026-11-18 | 2026-12-09 | git clone + grep | primary (docs) | Medium. The rendered site https://community.qday.io/guide/ was **not** opened; source may differ from the live site |
| 14 | qday-dev-skills | https://github.com/qday-io/qday-dev-skills | 2026-12-09 | git clone | — | Fork of a generic third-party skills repo. No chain facts |
| 15 | qday-io org repo list | `gh repo list qday-io` | 2026-12-09 | gh CLI | primary | High |
| 16 | Aevum RPC (live) | https://rpc-test.qday.info | 2026-12-09 | curl JSON-RPC (read-only: chainId, blockNumber, gasPrice, getCode, eth_call, getLogs) | primary | High |
| 17 | Aevum explorer API (live) | https://explorer-test.qday.info/api/v2 | 2026-12-09 | curl | primary | High. Contract creators, proxy info, `/stats` |
| 18 | Bundler (live) | https://bundler.qday.info | 2026-12-09 | curl JSON-RPC (`eth_chainId`, `eth_supportedEntryPoints`) | primary | High. Live. `bundler-test.qday.info` returned nothing |
| 19 | Faucet page | https://faucet.qday.info/en | 2026-12-09 | Chrome | primary | Medium. tUSD8 rule captured verbatim. FAQ answers didn't render (**gap**) |
| 20 | Faucet eligibility API | https://faucet.qday.info/gasapi/eligibility?address= | 2026-12-09 | curl (burn address only) | primary | High |
| 21 | Prior-build READMEs | warungpay, aevum-agent-commerce, paywarrant, payee-guard (`gh api …/readme`) | 2026-12-09 | gh CLI | secondary | Medium. ERC-8004 usage evidence |
| 22 | Canonical 4337/Kernel/8004 addresses | ZeroDev / eth-infinitism / ERC-8004 canonical addresses, probed by `eth_getCode` | 2026-12-09 | curl | secondary (addresses from canonical lists) | Medium |

## Gaps (labelled, not filled)

- **Discord** (https://discord.gg/bYPhjmrSfK): login-gated, not joined. Builder Challenge channels,
  faucet bot rules and any pinned addresses are unknown.
- **Submit form:** exact labels and required flags beyond git + video are unverified.
- **Faucet FAQ answers** (incl. "Why do I need mainnet funds to claim?") didn't render.
- **Stablecoin paymaster, session-key module, x402 facilitator** on Aevum: docs say "live", but there is no address or URL anywhere public.
- **AgentIdentity registry ABI:** unverified. Only `name`/`symbol` were confirmed. ERC-8004 function shape not checked.
- **Unidentified 4337-shaped contracts** called by the team deployer (`qday-aa-identity-pqc.md` §Evidence): low confidence.
- **Q&A tab** beyond the 10 most recent posts.
- **Whitepaper, staking, bridge, swap:** shallow by design (source paths noted in `sponsors/qday.md`).
- **Registration state:** the DoraHacks UI showed both "Unregister" and "Register" across tabs. The user must confirm.
