# Runsheet — Aevum Builder Challenge #1 (QDay)

Guide seat: claude-sonnet-5-5 · standard · high. Started 2026-12-09 15:20 UTC (16:20 WAT).

## Event
- **Name / URL:** Aevum Builder Challenge #1 — https://dorahacks.io/hackathon/qday/detail (DoraHacks; single page carries rules, prizes, criteria; no separate tracks page). Host: QDay (https://qday.io/). Virtual. Tags: AI, Stablecoin, Payments, Post-Quantum. Platform tech: Solidity, Foundry.
- **Deadline:** **2026-12-11 08:00 UTC = 09:00 WAT** (page: "2026/12/11 09:00 (UTC+1)"; description: "11 Dec, 16:00 HKT (08:00 UTC): Submissions close"). Read live 2026-12-09 15:21 UTC: ~40h 40m left.
- **After submit:** judging 12–14 Dec; **14 Dec Demo Day: top-5 finalists give a 3–5 min live video-call presentation** (user must be free); winners 15 Dec 14:00 HKT (06:00 UTC = 07:00 WAT).
- **Prizes (USDT):** 1st $800 · 2nd $500 · 3rd $200 (pool $1,500). Winners/participants also get a fast track into the QDay mainnet builder program (mainnet launch Feb). No sponsor tracks: one leaderboard, QDay is host and sole sponsor.
- **Task (verbatim gist):** "ship practical stablecoin payment related applications on the Aevum testnet ... using tUSD8. ... one end-to-end flow - including a smart contract, a simple interface or script, verified source code, and a short demo."
- **Submission requires:** public GitHub link; demo video; Aevum blockchain integration evidence (smart contracts, ERC-8004, QDay dapps); live deployment (demo/prototype UI or Docker image); project documentation (problem, architecture, core workflows, tech list); no malicious code.
- **Eligibility:** solo or team of 2–4 formed before the event; all code written inside the build window (16 Nov – 11 Dec); contracts on Aevum testnet with test tokens only.
- **Judging criteria (7, no numeric weights published on the page; extractor to confirm):** 1 UX and presentation · 2 Demo clear and well-structured (reliable e2e, verifiable on-chain activity: tx hashes, explorer links) · 3 Comprehensive documentation (README with flowcharts, env vars, testnet addresses, repro steps; integration depth) · 4 Innovation and originality (non-derivative; creative agentic mechanics) · 5 Technical quality and platform integration (smart accounts, scoped session keys, spending limits, identity primitives; resilience, tests, retries) · 6 Real-world utility and market potential · 7 Safety, trust and controls (least privilege, session expiry, spend caps, revocation, audit trail).
- **Public facts the guide saw (not the pack; extractor re-verifies):** public `qday-io/aevum-starter-kit` (Foundry `Checkout.sol` + Next.js app + TS examples; chain 44005; RPC https://rpc-test.qday.info HTTPS only; explorer https://explorer-test.qday.info; tUSD8 `0x456569838f1d43009A91ebA4263147Afd7233483`, 6 decimals, EIP-2612 + EIP-3009; EVM = Shanghai; 1,000-block log limit; explorer contract verifier not working; "judging counts activity on Aevum"). Faucet: Discord `/faucet` (1 tQDAY + 5 tUSD8, needs Discord ✅ in #verify) or https://faucet.qday.info. QDay GitHub org also holds `qday-bundler` (ERC-4337), `alto`, `demo-paymaster`, `kernel` (ZeroDev fork), `qday-pqc-sdk` (pushed 2026-12-05, no description). Whether 4337 / paymaster / ERC-8004 are LIVE on Aevum testnet is unconfirmed: the single biggest strategy unknown, pack must settle it.
- **Counts on DoraHacks page 2026-12-09:** 114 builds, 846 hackers.

## Project repo
- `Dotman-Bei/aevum-builder-challenge-1-2026` (private). Created by the guide 2026-12-09 per `references/repo-bootstrap.md` (event-named; idea-forge Step 4 will rename it to the project slug, record the rename here). Local clone: `C:\Users\bamig\Documents\VIBE CODE\Hackathons\aevum-builder-challenge-1-2026` (sibling of the kit).
- Commit identity pinned LOCALLY to `Dotman-Bei <140025488+Dotman-Bei@users.noreply.github.com>`. Global git email is the personal Gmail, so any other clone (e.g. a no-space build clone) must set the noreply identity before its first commit.
- **Path hazard:** the clone path contains a space ("VIBE CODE"). A prior campaign's Node tool broke on it. This stack also has the starter kit's Makefile and Foundry/pnpm; `make` is NOT installed on this machine. Architect must plan raw `forge`/`pnpm` commands (no `make`) and add a stack row that probes a spaced path; if it fails, build from a no-space clone.
- Flip to public only at Step 3, consent-gated (DoraHacks requires a public GitHub link).
- **KIT path correction:** kickoffs' `~/hackathons/build-system` does not exist on this machine. The kit is `C:\Users\bamig\Documents\VIBE CODE\Hackathons\build-system` (sibling of the project repo: `..\build-system`). Every kickoff's KIT line carries the real path.

## Tollgate
- Report: not yet created. Step 0a's Stage 0 creates it (0a is planned).
- Guide pre-probe 2026-12-09 (informational, not the report): git 2.54 OK · gh OK (Dotman-Bei, scopes repo/workflow/delete_repo) · Node v22.23.4 (starter kit wants 22+) · pnpm 10.33.0 · forge/anvil/cast 1.7.1 · **make MISSING** · ffmpeg 9.0.2 (gyan essentials build; `gfxcapture` NOT yet verified, row 10 decides Step 2.5) · Python 3.12.3 + uv · 43 GB free on C: · CLAUDECODE=1 · CLAUDE_CODE_EFFORT_LEVEL / SUBAGENT_MODEL(_FORCE) unset · design-taste-frontend installed with scripts/gate.mjs · claude-in-chrome responded in the guide session (the extractor session must connect its own).
- DoraHacks is behind an AWS WAF: plain curl returns a "Human Verification" page, so 0a MUST use the Chrome tools for the event page (the guide read it that way).

## Goal
User's prompt: "win the sponsor track". There is no separate sponsor track: QDay is host and sole sponsor, one leaderboard. Recorded as: **finish 1st overall ($800), at minimum top-5 (Demo Day) / top-3 prize.**
Skills: Solidity/DeFi, TypeScript/React, Python/ML.

## Strategy decisions
- **Steps:** 0a (time-boxed 45 min), 0 idea-forge (45 min), 1 architect, 3-preflight (parallel with 2: Discord faucet, test wallet), 2 orchestrator, 2.5 demo-studio (conditional on tollgate row 10; else user records), 3-closing (Vercel deploy, repo public, DoraHacks submit). Mode: guided, not autopilot (runway 40h: the idea and spec gates need the user's judgment).
- **Calendar fit:** fits, with the schedule below, only if the brief is scoped to ≤ ~8–10 plan tasks. Anything bigger does not fit.
- **Track shortlist (lanes, one build must hit all):** see chat strategy message 2026-12-09.
- **Risk appetite:** `safe-feasible` with one distinctive mechanic. Reasons in chat message.
- **Review mode for Step 2:** `autonomous` (overnight run; testnet-only funds; human gates still pause). Reasons in chat.
- **Sponsor depth (QDay only):** deep = Aevum chain config + RPC/explorer limits, tUSD8 (permit + EIP-3009), starter-kit `Checkout.sol` + relayer + `packages/aevum`, ERC-4337 stack (qday-bundler, alto, demo-paymaster, kernel), ERC-8004 registries, qday-pqc-sdk, faucet + Discord verify flow, DoraHacks submit form fields, 114 existing builds (prior art). Shallow = everything else (whitepaper, staking, bridge, swap).

## Schedule (WAT, UTC+1) — recorded 2026-12-09
| Block | WAT | UTC |
|---|---|---|
| Step 0a extract (cap 45 min) | 9 Dec 16:40–17:25 | 15:40–16:25 |
| Guide review + Step 0 idea-forge (cap 45 min) | 17:30–18:20 | 16:30–17:20 |
| Calendar-fit call + Step 1 architect (dialog + spec review, cap 110 min) | 18:25–20:15 | 17:25–19:15 |
| Step 3 preflight (Discord, wallet, faucet) in parallel with Step 2 start | 20:20 → | 19:20 → |
| Step 2 build, autonomous overnight | 20:30 → 10 Dec 07:00 | 19:30 → 06:00 |
| Step 2 must be GREEN or scope is cut | 10 Dec 10:00 | 09:00 |
| Step 2.5 demo + README polish | 10:00–14:00 | 09:00–13:00 |
| Step 3 closing: deploy, repo public, submit | 14:00–18:00 | 13:00–17:00 |
| Internal submit-by (11h buffer) | 10 Dec 22:00 | 21:00 |
| Hard backstop | 11 Dec 06:00 | 05:00 |
| **DEADLINE** | **11 Dec 09:00** | **08:00** |

## Step status
| Step | Status | Artifact | Verified | Seat settings it ran at |
|---|---|---|---|---|
| 0a | pending | docs/resources/2026-12-09-aevum-builder-challenge-1/ + docs/tollgate/ | — | — |
| 0 | pending | docs/idea-forge/*-brief.md | — | — |
| 1 | pending | docs/superpowers/{specs,plans}/ + manifest.json + docs/gates/submission-draft.md | — | — |
| 3 pre | pending | docs/gates/*-gate-ledger.md | — | — |
| 2 | pending | task commits | — | — |
| 2.5 | pending | docs/demo/*-demo-script.md | — | — |
| 3 close | pending | ledger + submission | — | — |

## Next action
User pastes the Step 0a kickoff (resource-extractor) in a fresh tab, model opus / effort high.

## Open blockers
1. Confirm you are registered on DoraHacks for this hackathon (page shows Unregister/Submit Build buttons; guide cannot see the account state) and a DoraHacks login works in your browser.
2. Join the QDay Discord (https://discord.gg/bYPhjmrSfK), react ✅ in #verify; needed for the faucet and the starter-kit/announcement channels. Human action.
3. `make` missing: starter kit Makefile targets unusable; plan raw commands.
