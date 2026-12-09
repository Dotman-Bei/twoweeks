# Runsheet — Aevum Builder Challenge #1 (QDay)

Guide seat: claude-sonnet-5-5 · standard · high. Started 2026-12-09 15:20 UTC (16:20 WAT).

## Event
- **Name / URL:** Aevum Builder Challenge #1 — https://dorahacks.io/hackathon/qday/detail (DoraHacks; single page carries rules, prizes, criteria; no separate tracks page). Host: QDay (https://qday.io/). Virtual. Tags: AI, Stablecoin, Payments, Post-Quantum. Platform tech: Solidity, Foundry.
- **Deadline:** **2026-12-11 08:00 UTC = 09:00 WAT** (page: "2026/12/11 09:00 (UTC+1)"; description: "11 Dec, 16:00 HKT (08:00 UTC): Submissions close"). Read live 2026-12-09 15:21 UTC: ~40h 40m left.
- **After submit:** judging 12–14 Dec; **14 Dec Demo Day: top-5 finalists give a 3–5 min live video-call presentation** (user must be free); winners 15 Dec 14:00 HKT (06:00 UTC = 07:00 WAT).
- **Prizes (USDT):** 1st $800 · 2nd $500 · 3rd $200 (pool $1,500). Winners/participants also get a fast track into the QDay mainnet builder program (mainnet launch Feb). **Correction 2026-12-09 (0a pack):** the page hides them, but the hackathon defines **8 tracks** (one per BUIDL, `is_multi_tracks_allowed: false`, no per-track prizes, `bounties_count: 0`): Invoice Payments 34 builds · Decentralized Payments 26 · Native AI Assistants 23 · Confirmation of Payee 14 · Payroll and Vesting 6 · Open Innovation 5 · Crowdfunding 3 · Digital Ownership 3. One leaderboard; QDay is host and sole sponsor. Guide re-read the API live: tracks, `timeline_end` 1796976000 = 2026-12-11T08:00:00Z, matches.
- **Task (verbatim gist):** "ship practical stablecoin payment related applications on the Aevum testnet ... using tUSD8. ... one end-to-end flow - including a smart contract, a simple interface or script, verified source code, and a short demo."
- **Submission requires:** public GitHub link; demo video; Aevum blockchain integration evidence (smart contracts, ERC-8004, QDay dapps); live deployment (demo/prototype UI or Docker image); project documentation (problem, architecture, core workflows, tech list); no malicious code.
- **Eligibility:** solo or team of 2–4 formed before the event; all code written inside the build window (16 Nov – 11 Dec); contracts on Aevum testnet with test tokens only.
- **Judging criteria (7, no numeric weights published on the page; extractor to confirm):** 1 UX and presentation · 2 Demo clear and well-structured (reliable e2e, verifiable on-chain activity: tx hashes, explorer links) · 3 Comprehensive documentation (README with flowcharts, env vars, testnet addresses, repro steps; integration depth) · 4 Innovation and originality (non-derivative; creative agentic mechanics) · 5 Technical quality and platform integration (smart accounts, scoped session keys, spending limits, identity primitives; resilience, tests, retries) · 6 Real-world utility and market potential · 7 Safety, trust and controls (least privilege, session expiry, spend caps, revocation, audit trail).
- **Public facts the guide saw (not the pack; extractor re-verifies):** public `qday-io/aevum-starter-kit` (Foundry `Checkout.sol` + Next.js app + TS examples; chain 44005; RPC https://rpc-test.qday.info HTTPS only; explorer https://explorer-test.qday.info; tUSD8 `0x456569838f1d43009A91ebA4263147Afd7233483`, 6 decimals, EIP-2612 + EIP-3009; EVM = Shanghai; 1,000-block log limit; explorer contract verifier not working; "judging counts activity on Aevum"). Faucet: Discord `/faucet` (1 tQDAY + 5 tUSD8, needs Discord ✅ in #verify) or https://faucet.qday.info. QDay GitHub org also holds `qday-bundler` (ERC-4337), `alto`, `demo-paymaster`, `kernel` (ZeroDev fork), `qday-pqc-sdk` (pushed 2026-12-05, no description). Whether 4337 / paymaster / ERC-8004 are LIVE on Aevum testnet is unconfirmed: the single biggest strategy unknown, pack must settle it.
- **Counts on DoraHacks page 2026-12-09:** 114 builds, 846 hackers.

## Project repo
- `Dotman-Bei/aevum-builder-challenge-1-2026` (private). Created by the guide 2026-12-09 per `references/repo-bootstrap.md` (event-named; idea-forge Step 4 will rename it to the project slug, record the rename here). Local clone: `C:\Users\bamig\Documents\VIBE CODE\Hackathons\aevum-builder-challenge-1-2026` (sibling of the kit).
- **RENAMED by idea-forge Step 4 (2026-12-09): `Dotman-Bei/twoweeks` (private, default branch main; description = the one-line solution).** Local folder keeps the old name `aevum-builder-challenge-1-2026` (open workspace); origin points at twoweeks. **Every kickoff REPO field = `Dotman-Bei/twoweeks`.** Old name redirects.
- Commit identity pinned LOCALLY to `Dotman-Bei <140025488+Dotman-Bei@users.noreply.github.com>`. Global git email is the personal Gmail, so any other clone (e.g. a no-space build clone) must set the noreply identity before its first commit.
- **Path hazard:** the clone path contains a space ("VIBE CODE"). A prior campaign's Node tool broke on it. This stack also has the starter kit's Makefile and Foundry/pnpm; `make` is NOT installed on this machine. Architect must plan raw `forge`/`pnpm` commands (no `make`) and add a stack row that probes a spaced path; if it fails, build from a no-space clone.
- Flip to public only at Step 3, consent-gated (DoraHacks requires a public GitHub link).
- **KIT path correction:** kickoffs' `~/hackathons/build-system` does not exist on this machine. The kit is `C:\Users\bamig\Documents\VIBE CODE\Hackathons\build-system` (sibling of the project repo: `..\build-system`). Every kickoff's KIT line carries the real path.

## Tollgate
- Report: `docs/tollgate/2026-12-09-tollgate.md` (Step 0a Stage 0, commit e982487). Verdicts: **0a CLEAR · 0 CLEAR · 1 CLEAR · 2 CLEAR on kit rows, gated on C1 (testnet funds) before any deploy/tx task · 2.5 CLEAR on hard rows (row 6 computer-use FAIL: record via ffmpeg gfxcapture + Chrome tools; row 12 ElevenLabs absent) · 3 CLEAR pending its session card.**
- Campaign rows: **C1 Aevum funds NOT PROBED (user action, hard for 2/2.5/3)** · C2 Foundry PASS in Git Bash only (not on PowerShell PATH) · C3 `make` FAIL (known, make-free commands in the pack) · C4 Go/liboqs FAIL, so `qday-pqc-sdk` is out of reach.
- Routing: top=opus→claude-opus-5-5, standard=sonnet→claude-sonnet-5-5, fast=haiku→claude-haiku-5-5, effort per-spawn, no defeating env knobs; executor variants NOT installed in the project repo (throwaway-tab prompt before Step 2).
- Kit checkout is 2 ahead / 0 behind origin (user's local faucet-playbook commits); not stale, not a blocker.
- Guide pre-probe 2026-12-09 (informational, not the report): git 2.54 OK · gh OK (Dotman-Bei, scopes repo/workflow/delete_repo) · Node v22.23.4 (starter kit wants 22+) · pnpm 10.33.0 · forge/anvil/cast 1.7.1 · **make MISSING** · ffmpeg 9.0.2 (gyan essentials build; `gfxcapture` NOT yet verified, row 10 decides Step 2.5) · Python 3.12.3 + uv · 43 GB free on C: · CLAUDECODE=1 · CLAUDE_CODE_EFFORT_LEVEL / SUBAGENT_MODEL(_FORCE) unset · design-taste-frontend installed with scripts/gate.mjs · claude-in-chrome responded in the guide session (the extractor session must connect its own).
- DoraHacks is behind an AWS WAF: plain curl returns a "Human Verification" page, so 0a MUST use the Chrome tools for the event page (the guide read it that way).

## Goal
User's prompt: "win the sponsor track". There is no separate sponsor track: QDay is host and sole sponsor, one leaderboard. Recorded as: **finish 1st overall ($800), at minimum top-5 (Demo Day) / top-3 prize.**
Skills: Solidity/DeFi, TypeScript/React, Python/ML.

## Strategy decisions
- **Steps:** 0a (time-boxed 45 min), 0 idea-forge (45 min), 1 architect, 3-preflight (parallel with 2: Discord faucet, test wallet), 2 orchestrator, 2.5 demo-studio (conditional on tollgate row 10; else user records), 3-closing (Vercel deploy, repo public, DoraHacks submit). Mode: guided, not autopilot (runway 40h: the idea and spec gates need the user's judgment).
- **Calendar fit:** fits, with the schedule below, only if the brief is scoped to ≤ ~8–10 plan tasks. Anything bigger does not fit.
- **Track shortlist (revised after the pack; one track per BUIDL, track = label + minimum bar, not a prize pool):** (1) **Payroll and Vesting** (6 builds; streams with create / real-time withdraw / cancel; Solidity/DeFi fit; supported EOA + tUSD8 path; micro-amount demo suits scarce faucet funds), (2) **Digital Ownership** (3 builds; payment-triggered issuance/renewal/transfer/refund rules), (3) **Open Innovation** (5 builds; min bar is only an e2e tUSD8 flow + verified contracts, widest scope). Skipped: Native AI Assistants (23, needs an LLM + file parsing, demo-reliability risk), Invoice (34) and Decentralized Payments (26) crowded, Confirmation of Payee (ERC-8004 registry officially not live until Q1 2027).
- **Themes idea-forge must treat as taken (pack prior-art.md):** agent allowance/spend-cap vaults (~35), exact-amount invoice + EIP-3009 receipt (~20), payee name directories (14+), escrow release (~10).
- **Hard dependencies to avoid (pack):** ERC-4337 smart accounts (bundler live but unsupported, no Aevum paymaster), ERC-8004 registry (unverified AgentIdentity ERC-721 only), qday-pqc-sdk (no Go/Windows; PQ verify off-chain only), x402 facilitator (no URL). Supported path = EOA + tUSD8 (EIP-2612/EIP-3009) + starter-kit relayer.
- **Risk appetite:** `safe-feasible` (kept after the pack). Reasons: differentiation is cheap in the sparse tracks, while the build risks are real (faucet scarcity, unsupported 4337, Shanghai EVM quirks, 38h clock); criteria 1-3 reward execution. User decides.
- **Review mode for Step 2:** `autonomous` (overnight run; testnet-only funds; human gates still pause). Reasons in chat.
- **Sponsor depth (QDay only):** deep = Aevum chain config + RPC/explorer limits, tUSD8 (permit + EIP-3009), starter-kit `Checkout.sol` + relayer + `packages/aevum`, ERC-4337 stack (qday-bundler, alto, demo-paymaster, kernel), ERC-8004 registries, qday-pqc-sdk, faucet + Discord verify flow, DoraHacks submit form fields, 114 existing builds (prior art). Shallow = everything else (whitepaper, staking, bridge, swap).

## Schedule (WAT, UTC+1) — recorded 2026-12-09 (0a finished ~16:50, ~35 min ahead of plan)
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

## Calendar-fit call (2026-12-09 ~16:40Z / 17:40 WAT, after the brief)
**Fits, with conditions.** ~38.3h to deadline, ~35 min ahead of schedule. Scope is 3 must-haves (notice-stream contract = the longest pole and security-sensitive, advance pool, bounded agent) + a landing page and app (design-taste gate) + scripted run + README + demo. That is bigger than a plain streaming app. Conditions handed to the architect: ≤ ~12 build tasks; a contracts → deploy script → scripted-run vertical slice that is green before any UI task, so the scripted run alone satisfies "interface or script" if the UI lags; an explicit cut ladder (gasless worker actions, optional LLM/AgentIdentity garnish, LP-screen polish, landing sections beyond hero + how-it-works, audit-feed filters) built as leaf tasks; every deploy / fund-transfer / key / Vercel / repo-public task `human_gate: true`. Hard checkpoint: Step 2 GREEN by 10 Dec 10:00 WAT or the cut ladder fires.

## Schedule slip (recorded 2026-12-09 21:35 WAT)
Step 1 took until ~21:20 WAT (planned 20:15). Step 2 now starts ~21:50 WAT, leaving ~12h to the 10 Dec 10:00 WAT green checkpoint. Still fits; the cut ladder is the lever. The human-gated T8 (keys, funding, Aevum deploy + run) needs the user awake and a Foundry keystore imported: do the preflight BEFORE sleeping so T8 isn't the overnight blocker.

## Step 3 follow-ups the submission draft does not cover (found at the Step 1 review)
- DoraHacks BUIDL records carry a **logo** (`image_url`), tech tags (e.g. `layer2:QDay`, Solidity, Foundry) and a free `links[]` list for explorer tx links: the draft has none of these. Concierge/guide to prepare them; logo per the user's preferred shape (memory: reference-submission-style).
- Track field must be set to Payroll and Vesting on the form. Team = solo (a teammate cannot be added: "formed prior to the event").

## Step status
| Step | Status | Artifact | Verified | Seat settings it ran at |
|---|---|---|---|---|
| 0a | **done** | docs/resources/2026-12-09-aevum-builder-challenge-1/ (commit 1e2dfea: INDEX, event, tracks, prior-art with all 114 builds, sponsors/qday + qday-chain + qday-starter-kit + qday-aa-identity-pqc) + docs/tollgate/2026-12-09-tollgate.md (e982487) | 2026-12-09 15:55Z guide: pulled, tree clean, noreply identity on every commit; event/criteria text matches the live page read by the guide word for word; deadline epoch + 8 tracks + one-track-per-BUIDL re-read from the live DoraHacks API; bundler.qday.info answers chain 0xabe5 + EntryPoint v0.7; EntryPoint (16,035 B), tUSD8 proxy and AgentIdentity proxy have code on Aevum. INDEX gaps read (Discord, submit form, faucet FAQ, live docs site) | claude-opus-5-5 · effort high |
| 0 | **done** | docs/idea-forge/2026-12-09-twoweeks-brief.md (commits fc4d512, 75c183e; 381 lines) | 2026-12-09 16:35Z guide: pulled, tree clean, noreply identity on every commit; rename to twoweeks verified via gh (private, description set); all sections present incl. Feasibility notes with pack-transcribed addresses/limits; Core Requirements of Payroll and Vesting quoted verbatim and mapped; out-of-scope list honours every avoided dependency; emitted architect block DOCS names brief + pack + tollgate + event URL | claude-opus-5-5 · effort max (user-set per kickoff) |
| 1 | **done** | docs/superpowers/specs/2026-12-09-twoweeks-design.md (b399c08, 5fcd7ca, ba5db63) + 5 plan files (contracts, ops, web, ship, cut-ladder; 6,063 lines) + manifest.json (19 tasks: 13 build/ops + 6 cut-ladder leaves; human_gate only on ops:8 and ship:13) + docs/gates/submission-draft.md + tollgate §3 stack rows S1-S14 + docs/tollgate/2026-12-09-stack-probe.sh (all ec77aa2) | 2026-12-09 ~20:35Z guide: pulled, clean, noreply identity on every commit; spec read in full and the stream/pool/budget math and scripted-run numbers re-derived by hand; manifest re-validated with my own script: 19 tasks, DAG acyclic, every requires has a provider that is an ancestor, efforts present, every human_gate/xhigh task is `top`, commit + gate command + every file path of every task found verbatim in its plan; 64-hex literals in plans are only anvil public dev keys (guarded against 44005); stack probe re-run quick mode S1-S7, S9-S12 PASS (S8 spaced-path full probe taken from the architect's PASS, orchestrator re-probes at boot; S13 Vercel NOT PROBED, human at ship:13) | claude-opus-5-5 · effort xhigh |
| 3 pre | pending | docs/gates/*-gate-ledger.md | — | — |
| 2 | **in-progress** (started ~21:55 WAT) | contracts:1-5 + ops:6-7 committed (f07d0c0 … 5fa75d7) by 22:33 WAT, ~40 min for 7 tasks; web:9-11 running; **ops:8 (human gate) reached 22:30 WAT** | guide spot-check of the git log only; full verification at the end | orchestrator: claude-opus-5-5, effort high (user-set per kickoff) |
| 2.5 | pending | docs/demo/*-demo-script.md | — | — |
| 3 close | pending | ledger + submission | — | — |

## Guide working-copy rule (from 2026-12-09 22:33 WAT)
The orchestrator edits the project working copy `aevum-builder-challenge-1-2026` mid-task. The guide never runs `git add -A`, `pull --autostash` or anything that touches that tree while Step 2 is live: guide commits go through a separate scratch clone.

## ops:8 decision (2026-12-09 22:40 WAT)
ops:8 was written as 'the human runs every step in Git Bash', and wants the user's funded wallet exported as a keystore. The user works only in the chat panel, and the kit forbids a session touching or importing the user's own wallet. Decision: the **gate-concierge (opus/high, since it executes a human_gate task) runs ops:8 per-gate on consent**, in its own no-space clone `C:\dev	woweeks-ops`, with a fresh BURNER owner/deployer + LP/agent/Ada/Ben wallets (keys never echoed, .env/keystores git-ignored). The user funds the burner owner from their MetaMask wallet (their own action): ~2.5 tUSD8 + ~0.4 tQDAY, keeping ~2.5 tUSD8 + ~0.6 tQDAY for re-runs. The concierge commits only `deployments/44005*.json` and the ledger; the orchestrator is told to pull, run the evidence gate and mark ops:8 done.

## ops:8 DONE (2026-12-09 ~23:35 WAT), verified by the guide
Executed by the gate-concierge (opus/high) per gate, burner wallets, own clone C:\dev	woweeks-ops; ledger `docs/gates/2026-12-09-gate-ledger.md` (59cb966), evidence commit **7f21d9e** (only deployments/44005.json + 44005-run.json). Guide checks: all 22 receipts re-read on-chain match the recorded status (16 ok, 3 refused, 1 BelowGuarantee + 2 NotEmployer reverted); code present at both addresses; totals conserve (deposits 1,350,000 = paid 859,000 + refunds 491,000 units; LP fee 2,430); no key text in either file; burner owner back to exactly 2.5 tUSD8.
- **TwoWeeks** `0xf1409902A4E5d55099C0F371544c931426178aB9` · **HiringPolicy** `0x41067a38a18455e1443444559B2bddB1d2436150` · tUSD8 `0x456569838f1d43009A91ebA4263147Afd7233483` · deploy block 5,315,307 · deploy commit `e8d7944dfc0fabe5efcdac418aa9820f4e645241` (README and submission link this).
- Burner role wallets (owner/agent/LP/Ada/Ben) keys live ONLY in `C:\dev	woweeks-opsgent\.env`. A Demo Day / video re-run needs a fresh deploy + role top-ups, each on user consent. Owner still holds ~0.394 tQDAY + 2.5 tUSD8; user's own wallet keeps ~2.5 tUSD8 + ~0.6 tQDAY.
- Still pending (closing pass): ship:13 Vercel + repo public, demo video (demo-studio), submission-draft TBD fields, DoraHacks form (+ logo, tags, links[]), final Submit.

## Next action
Throwaway tab: copy the kit's executor-*.md variants into `.claude/agents/`, add `.gitattributes` (`* text=auto eol=lf`, renormalize), commit + push. Then the Step 2 orchestrator kickoff (opus / high, FRONTEND lines on top), then the concierge preflight in parallel. Idea: **TwoWeeks** (notice-period salary streams + risk-free advances + a bounded AI hiring agent; track Payroll and Vesting).

## Open blockers
0. ~~C1 test funds~~ **MOSTLY CLEARED 2026-12-09 ~16:05Z.** User claimed the Discord `/faucet` once (account old enough, ✅ done); guide verified on-chain via read-only RPC: test wallet holds **1.0 tQDAY + 5.0 tUSD8**, both faucet txs status 0x1 (block 5294053). The wallet address is deliberately not recorded in the repo. Budget is therefore tight: ~5 tUSD8 total (Discord is once per account/address; web tUSD8 faucet still needs a mainnet ETH/USDT/USDC balance, 1/day) and 1 tQDAY gas (web tQDAY tab gives 5 per 24h, top up there). Design and demo for micro-amounts; develop against the starter kit's anvil fork. Still open: no second funded address for a payer/payee split unless the web faucet qualifies one (user can pre-check `faucet.qday.info/gasapi/eligibility?address=`).
1. ~~DoraHacks registration~~ **confirmed registered by the user 2026-12-09.**
2. ~~Discord join + verify~~ **done by the user (faucet bot answered 2026-12-09 17:00 WAT).**
3. `make` missing: starter kit Makefile targets unusable; plan raw commands.
