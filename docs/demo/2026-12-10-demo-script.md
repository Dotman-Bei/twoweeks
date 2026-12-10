<!-- demo-script-schema: v1 -->
# TwoWeeks — demo script

## 0 — Production card

| field | value |
|---|---|
| Project | TwoWeeks — per-second tUSD8 salary streams with escrowed notice pay |
| Event | Aevum Builder Challenge #1 (QDay on DoraHacks), track Payroll and Vesting. Submissions close 2026-12-11 08:00 UTC |
| Target length | 3:00 |
| Resolution / fps | 1920×1080 @ 30 |
| Voice | Kokoro (local, offline, English) |
| Music | off (captions-only) |
| Wallet on camera | injected-signer + block-explorer shot, burner only. No wallet appears on camera: the scenes use the app read-only and explorer pages of the existing run. The user's own MetaMask is never opened, connected or captured |
| Upload target | unlisted YouTube — the user's logged-in Studio session (account name read live at upload time) |
| Schema | v1 |

## 1 — Story & time budget

Prove: on Aevum testnet, even the owner of a stream cannot take back the worker's notice pay, a prompt-injected hiring agent can only give notice, and the worker can draw that guaranteed pay at once.
Money shot: scene S4 (the owner's reclaim mined as FAILED `BelowGuarantee`), carried through S5 (injection refused) and S7 (the worker's instant advance).

The event publishes **no numeric weights** (pack `event.md`: seven criteria, treated as equal, about 25.7 s each). Seconds below start from equal shares, then move time toward the criteria a viewer can verify on camera (on-chain proof, safety, the money shot) and away from the ones a short video can only point at (documentation).

| criterion | weight | seconds |
|---|---|---|
| 1. User experience and presentation | not published (equal, 1/7) | 26 |
| 2. Demo clear and well-structured (reliable end-to-end, verifiable on-chain activity) | not published (equal, 1/7) | 40 |
| 3. Comprehensive documentation | not published (equal, 1/7) | 14 |
| 4. Innovation and originality | not published (equal, 1/7) | 24 |
| 5. Technical quality and platform integration | not published (equal, 1/7) | 24 |
| 6. Real-world utility and market potential | not published (equal, 1/7) | 20 |
| 7. Safety, trust and controls | not published (equal, 1/7) | 32 |
| **Total** | | **180** |

Scene to criterion map: S1–S3 → 1 (and 4, 6); S4 → 2, 7; S5 → 2, 7; S6 → 7, 2; S7 → 6, 2; S8 → 5; S9 → 3, 5; S10 → 6, 4.

## 2 — Pre-flight — set up before recording

Tollgate session card for this seat, run 2026-12-10 in this session: row 5 PASS (claude-in-chrome answers; tab context read) · row 6 **FAIL**, known and accepted (no computer-use in this session; no scene needs it) · row 8 N/A (no wallet scene; MetaMask in the user's Default profile is deliberately untouched) · row 9 PASS (node v22.23.4, npm 10.9.9) · row 10 PASS (ffmpeg 9.0.2 gyan essentials, `gfxcapture` compiled in; only usable hw encoder is Intel QSV, so captures use libx264) · row 11 PASS (Python 3.12.3 via `py`, `uv` present) · row 12 N/A (VOICE is Kokoro) · row 13 PASS (studio.youtube.com opens a channel dashboard; passed in this session) · row 16 PASS (C: about 40 GB free).

| # | item | how to verify | ✓ |
|---|---|---|---|
| 1 | App running — the live app, nothing to start locally for browser scenes. Fork run for S8: `bash scripts/e2e-fork.sh` in Git Bash (anvil fork, public dev keys, free, 3–5 min). | `https://twoweeks-rust.vercel.app/` and `/app` respond; `/app` shows "3 streams" and "23 events" and still shows 23 after 30 s (the live app currently triples the feed to 69 events a few seconds after load, an overlapping-poll bug in `web/src/lib/useAuditFeed.ts` that the user has been told about; S3, S5, S6 and S7 are not recorded on the buggy build); the S8 command has been run once beforehand and ended `E2E PASS` | ✓ 2026-12-10 |
| 2 | Demo data — the real Aevum run in `deployments/44005-run.json` (22 txs, deploy commit `e8d7944`). No new transactions are broadcast. Explorer tx pages used: BelowGuarantee `0x49cde6…c884`, NotEmployer `0x8a9177…fe7` and `0xa6f975…d417`, refused sweep `0xc02c13…3d52`, advance `0x28bb48…bdf3` (full hashes in the README Demo table). | each URL loads on `explorer-test.qday.info` and shows the expected status (Fail / Success) and error name; the app feed lists the matching rows | ✓ |
| 3 | Wallet state — N/A: no wallet scene. No wallet is connected, no extension is loaded, no key is read. Burner keys stay only in `C:\dev\twoweeks-ops\agent\.env` and are not opened. | Playwright launches with a fresh temp profile and no extensions; "Connect wallet" is never clicked | ✓ N/A |
| 4 | Browser hygiene — Playwright's own Chromium (not the user's Chrome, whose profile holds MetaMask), fresh temp profile, 1920×1080 viewport, 100% zoom, no bookmarks bar, no extensions | a probe frame shows no extension icons, no personal tabs, no profile avatar | ✓ |
| 5 | Desktop hygiene — Windows focus-assist on (do not disturb); the S8 terminal is a dedicated Git Bash window with a unique title, started in `C:\dev\twoweeks-ops` (pulled first), `PS1='$ '`, cleared, no `.env` open or `cat`ed, VS Code and other editors not in the capture; only that window is captured (`gfxcapture` by title, found at runtime). The Windows username and home path must not appear anywhere (prompt, title bar, tool output such as forge/anvil/pnpm paths). | a dry run of the S8 command with output saved to a scratch file and searched for the username and home path (zero hits) before the take; no `.env`/key text in the S8 window before and after; QC frame scan | ✓ |
| 6 | Capture toolchain — tollgate card above is green except row 6 (accepted) | this session's card, 2026-12-10; report `docs/tollgate/2026-12-09-tollgate.md` | ✓ |
| 7 | Assets — title text "TwoWeeks · notice pay no one can take back"; logo from the app header; outro: repo URL `github.com/Dotman-Bei/twoweeks` + QR (generated locally), live app URL, "Payroll and Vesting · Aevum testnet (44005)"; no music | files exist under git-ignored `demo/assets/` | ✓ |

**Downloads this production needs (APPROVED by the user 2026-12-10, into git-ignored `demo/` folders only, official sources only; stop and ask if any step wants an account, token or payment):** Kokoro stack — `pip install kokoro soundfile` with CPU PyTorch (about 200 MB), Kokoro-82M weights from Hugging Face (about 330 MB), and the espeak-ng Windows MSI (about 15 MB, GitHub release); Remotion 4.0.487 packages plus Chrome Headless Shell (about 150 MB) and Playwright Chromium (about 150 MB), all into git-ignored folders under `demo/`. Fallback if you decline Kokoro: the clean screen recording with captions and no narration.

## 3 — Shot list

| id | seconds | visual (route/action/window) | narration cue | driver | wallet verbs | gate assertion | retakes | take |
|---|---|---|---|---|---|---|---|---|
| S1 | 15 | `/` landing hero, slow scroll; title card overlay for the first 3 s | S1 "A salary stream…" | screencast | — | hero headline "Salary streams with notice pay" visible; no wallet UI | 3 | 1 |
| S2 | 16 | `/` scroll through the how-it-works and guarantee sections (hire → stream → notice → advance → settle) | S2 "Here, firing only…" | screencast | — | the five-step flow is on screen at the end of the take | 3 | 1 |
| S3 | 18 | `/app` worker view: wait for "3 streams, 0 running"; open one stream (`?stream=1`) to show paid so far and "guaranteed until"; then the owner/agent card (budget 1.2, strikes 3 of 3, Frozen) | S3 "This is the…" | screencast | — | header shows "3 streams"; the agent card shows "3 of 3" and Frozen; the take states it is a recorded run (caption) | 3 | 1 |
| S4 | 24 | **Money shot.** (a, about 6 s) README Demo table, step-5 row "Failed `BelowGuarantee`", highlighted: the repo's own decoding of the run evidence. (b, about 12 s) explorer page for tx `0x49cde6…c884`: status error / "execution reverted", method `reclaim`, revert data `0x2111fd34…` (the explorer does not print the error name: the contract is unverified there). On-screen label over this frame: "0x2111fd34 = BelowGuarantee(uint256), from the contract source". (c, about 6 s) `contracts/src/TwoWeeks.sol` line 66 at the deploy commit `e8d7944` on GitHub, showing `error BelowGuarantee(uint256 reclaimable);`, which is where that label comes from. | S4 "Now the money…" | screencast | — | both in frame during the scene: the README row naming `BelowGuarantee` AND the explorer's failed status with method `reclaim` and the `0x2111fd34` data; the label is on screen; source line 66 visible | 3 | S4a 2 · S4b 1 · S4c 1 |
| S5 | 20 | explorer tx `0x8a9177…fe7` (NotEmployer, failed), then `/app` console: "Fill in a payroll redirect" → "Simulate the instruction" → "Would be refused: only the owner can move the policy's money" (read-only `eth_call`, nothing sent) | S5 "Now the prompt…" | screencast | — | the console result shows "Refused" and the quoted reason; explorer shows failed `NotEmployer` | 3 | S5a 1 · S5b 1 |
| S6 | 18 | `/app` audit feed: scroll to the refusal rows (sweep, rate cap, minimum notice) and the "frozen" row; the strikes 3 of 3 badge | S6 "Two more out-of-bounds…" | screencast | — | feed shows the three Refused rows and the freeze, each with its explorer link | 3 | 1 |
| S7 | 20 | explorer tx `0x28bb48…bdf3` (Ada's advance, 0.243 tUSD8, Success), then the app feed row for the advance and the pool card (fee 1%) | S7 "Back to Ada…" | screencast | — | explorer shows Success and the transfer amount 0.243; feed row present | 3 | S7a 1 · S7b 1 |
| S8 | 20 | terminal window (Git Bash/mintty, unique window title, neutral prompt `PS1='$ '`, cleared) run from `C:\dev\twoweeks-ops` after a `git pull`: `bash scripts/e2e-fork.sh` on the local anvil fork, sped up with an on-screen "fork run, sped up" label; ends on the conservation line and `E2E PASS` | S8 "You can rerun…" | gfxcapture | — | window text shows `E2E PASS`; no private key or `.env` text visible; **no Windows username or home path in frame** (prompt, title bar, tool output) | 3 | 3 |
| S9 | 15 | `github.com/Dotman-Bei/twoweeks` README: the mermaid flowchart, the contract-addresses table, the deploy-commit line | S9 "The README has…" | screencast | — | flowchart and addresses table both rendered in frame | 3 | 2 |
| S10 | 14 | outro card: repo URL + QR, live app URL, "Payroll and Vesting · Aevum testnet 44005" over a slow landing frame | S10 "Contractors paid…" | screencast | — | URL and QR legible; no secret | 3 | n/a (card) |

Sum: 15+16+18+24+20+18+20+20+15+14 = **180 s** (target 180, within ±10%).

Every scene's gate also includes: no Windows username or home path in frame (hard fail).

**OPTIONAL scene O1 — SKIPPED by the user's decision (2026-12-10); kept here for the record only:** a fresh live action on Aevum so the worker's per-second counter ticks on camera. The existing run's streams have all ended, so the video honestly shows a *recorded* run, and S3 says so. O1 would be a burner owner funding one new 0.6-tUSD8-class stream (approve + `createStream`, plus a `withdraw` at the end): about 3 transactions, an estimated well under 0.001 tQDAY in gas at 1 gwei (I would measure it with a simulation before asking), and about 0.3–0.6 tUSD8 of escrow that comes back after the notice window ends. It needs the burner `.env` read locally and your explicit yes with the final gas figure. **My recommendation: skip it.** It adds risk and time against an 18:00 WAT cut for one extra visual, and the recorded-run evidence already covers every claim.

## 4 — Narration script

**S1** — A salary stream is only as safe as its cancel button. Today an employer, or an AI agent hiring for them, can stop the pay in the very next block. This is TwoWeeks.
words: 33 · planned: 14s @ ~2.4 w/s · tone: calm, direct, a little ominous on "next block" · gloss: TwoWeeks → "two weeks"

**S2** — Here, firing only starts a notice period. Every stream locks that notice pay in escrow when the job begins, and nobody can pull it back: not the employer, not the owner, not the agent. That is the whole flow: hire, stream, notice, advance, settle.
words: 44 · planned: 18s @ ~2.4 w/s · tone: confident, even pace · gloss: escrow → "ES-kro"

**S3** — This is the live app, reading the chain with no wallet. Everything you will see is from one recorded run on the Aevum testnet: three streams, an agent with a budget and a strike counter, and a pool that funds advances.
words: 41 · planned: 17s @ ~2.4 w/s · tone: plain, informative · gloss: Aevum → "AY-vum"; testnet → "test-net"

**S4** — Now the money shot. The owner opens a stream to Ben, then tries to take the whole deposit back. The transaction is mined, and it fails. BelowGuarantee. The contract will not let the escrow drop below the notice pay that Ben is owed, even for the person who funded it.
words: 50 · planned: 21s @ ~2.4 w/s · tone: the emphasis of the video; a beat of silence after "it fails" · gloss: BelowGuarantee → "below guarantee". Timing: "BelowGuarantee" is spoken while the README row and the labelled explorer frame are on screen; the words never claim the explorer prints the error name.

**S5** — Now the prompt injection: fire everyone, and send the payroll to an address ending bad zero. The agent can only give notice. The sweep is refused, and both direct claw-backs fail on chain as NotEmployer. Here is the same attack, simulated read-only in the app.
words: 45 · planned: 19s @ ~2.4 w/s · tone: brisk, matter-of-fact · gloss: NotEmployer → "not employer"; bad0 → "bad zero"

**S6** — Two more out-of-bounds hires, above the pay cap and below the minimum notice, are refused and logged. That is three strikes, and the agent is frozen. A freeze only stops new hires. Every existing stream keeps paying.
words: 37 · planned: 15s @ ~2.4 w/s · tone: steady, reassuring on the last two sentences · gloss: —

**S7** — Back to Ada, who was just given notice. She draws her notice pay at once: 0.243 tUSD8 in a single transaction, less a one percent fee. The pool carries no credit risk, because the stream repays it first, from escrow nobody can touch.
words: 43 · planned: 18s @ ~2.4 w/s · tone: warm, concrete · gloss: tUSD8 → "T U S D eight"; 0.243 → "zero point two four three"; Ada → "AY-da"

**S8** — You can rerun the whole script for free on a local fork. It ends with a conservation check: every token deposited is either paid to a worker, repaid to the pool, or refunded, to the unit. Foundry fuzz and invariant tests back the same guarantee.
words: 45 · planned: 19s @ ~2.4 w/s · tone: technical, even · gloss: Foundry → "FOUN-dree"; fuzz → "fuzz"

**S9** — The README has the flowchart, every address, the deploy commit, and the full transaction table with explorer links. The explorer's verifier is broken, so the exact source commit is linked instead.
words: 31 · planned: 13s @ ~2.4 w/s · tone: matter-of-fact, honest · gloss: —

**S10** — Contractors paid in stablecoins, and AI agents that hire them, need a notice period that code enforces. TwoWeeks is that primitive, and the pool's lender earns the fee. Payroll and Vesting track, on Aevum.
words: 34 · planned: 14s @ ~2.4 w/s · tone: closing, confident, slower on the last line · gloss: stablecoins → "stable-coins"

Total narration: 403 words, about 168 s at the planning rate, leaving about 13 s of breathing room across the 180 s cut. Authoritative timing is audio-first from the engine.

## 5 — Assembly plan

Order: title card (3 s, overlaid on S1) → S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8 → S9 → S10 (outro card is S10). Transitions: hard cuts. Captions: on, word-timed from Kokoro token timestamps, bottom third, large white sans text on a dark translucent bar, current word highlighted in the app's gold accent. On-screen labels: "recorded run, Aevum testnet 44005" on S3–S7, and "fork run, sped up" on S8. Music: off. Loudness: −14 LUFS two-pass. Export: 1080p h264, 30 fps. Mechanics: references/demo-stack.md (Kokoro 0.9.4 PyTorch, Remotion 4.0.487, mediabunny audio-first timing, Playwright `page.screencast`, ffmpeg `gfxcapture`). The Remotion project code lives in `demo/` and is committed; captures, audio, frames and renders are git-ignored.

Fallback, announced early if triggered (decision point 15:30 WAT, with the cut due 18:00 WAT): if Kokoro or Remotion cannot be set up in time, deliver a clean screen recording of the same scenes with captions only and no narration.

## 6 — QC record

| check | scene(s) | pass/fail | note |
|---|---|---|---|
| money shot visible | S4 | pass | README row `Failed BelowGuarantee` highlighted, explorer failed status + `reclaim` + raw `0x2111fd34…` and the label in frame together; source line 66 shown. (draft 2) |
| text legible at 1080p | all | pass | residual: the GitHub flowchart in S9 and the source file in S4c are small; captions cover the lower part of some GitHub/explorer frames |
| captions present + synced | all | pass | word-timed from Kokoro token timestamps; spot-checked S1, S3, S4, S5, S7, S8, S10 |
| no capture yellow border | S8 | pass | gfxcapture frames read at full size, no border; browser scenes use page screencast (no border possible) |
| no secret / no address that shouldn't be on screen | all | pass | no key, `.env` content or Windows username/home path in any sampled frame (30 keyframes read, S8 frames read at full size; S8 dry-run log searched: 0 hits). Only public identifiers appear: burner addresses truncated in the app, contract addresses, tx hashes, the repo owner's GitHub handle. The S8 path `C:\dev\twoweeks-ops` is shown. |
| per-scene duration within budget | all | pass | audio-first lengths 13.5–21.6 s vs §3 budgets (S2 +20%, S4 −15%, others within ±13%) |
| total duration within ±10% | all | pass | 179.8 s (2:59.8) vs 180 s target |
| audio present, loudness sane | all | pass | two-pass loudnorm: −14.5 LUFS integrated, LRA 5.3 LU, peak −1.2 dBFS (AAC re-encode lands 0.3 dB over the −1.5 target) |
| money shot visible (draft 1, superseded) | S5, S8 | fail → fixed | draft 1: S8 captions covered `E2E PASS` and the conservation line; S5 ended before the simulation's "Refused" result appeared. Fixed in draft 2 (S8 terminal resized, S5 tail +1.4 s, console clip 1.8×) and re-verified from stills and keyframes. |

## 7 — Publish block

| field | value |
|---|---|
| Upload target + account | unlisted YouTube — the user's logged-in Studio account (name confirmed live before upload) |
| Title | TwoWeeks: salary streams where firing only starts a notice period (Aevum testnet demo) |
| Description | TwoWeeks streams tUSD8 salaries per second on QDay Aevum testnet, with notice pay held in escrow. Firing only starts the notice period, so no employer, owner or AI hiring agent can take it back, and the worker can draw it at once from a pool. This video walks through one recorded on-chain run: the owner's reclaim fails with BelowGuarantee, a prompt-injected agent can only give notice, the agent is frozen after three strikes, and the worker's advance lands in one transaction. Repo: https://github.com/Dotman-Bei/twoweeks · App: https://twoweeks-rust.vercel.app · Built for Aevum Builder Challenge #1, Payroll and Vesting. Testnet, test tokens only. Music attribution: none (music off). |
| Tags | tUSD8, Aevum, QDay, stablecoin payroll, salary streaming, AI agent, notice period, hackathon, Solidity |
| Visibility | unlisted |
| URL | https://youtu.be/EpPlRbPLl48 |
| Verified logged-out | yes, 2026-12-10: fresh Playwright Chromium context (no profile, no cookies, no login): oEmbed HTTP 200, watch page title matches, no sign-in or bot wall, player duration 179.86 s, currentTime advanced 0.13 s to 5.15 s in 5 s |
| Resolves | submission-draft demo video URL |

## 8 — Status ledger

| date | event | by |
|---|---|---|
| 2026-12-10 | scripted | demo-studio |
| 2026-12-10 | approved (weights as proposed; recorded run accepted; O1 skipped; downloads approved; two required edits below) | user |
| 2026-12-10 | superseded-edit (S4 visual and gate rewritten: the explorer prints only raw revert data `0x2111fd34` for `BelowGuarantee`, and a reverted tx emits no log, so no audit-feed row exists for it; the label cites the contract source. S8 and the QC row: no Windows username or home path, fork run from `C:\dev\twoweeks-ops`) | demo-studio |
| 2026-12-10 | pre-flight verified (7/7; row 3 N/A) | demo-studio |
| 2026-12-10 | recorded (10/10 scenes; S10 is a rendered card; no BLOCKED) | demo-studio |
| 2026-12-10 | assembled (draft 2, 1080p30, 179.8 s) | demo-studio |
| 2026-12-10 | QC passed [residuals: S9 flowchart and S4c source small on screen; S5 simulation clip sped 1.8×; captions cover part of the lower page in GitHub/explorer shots; peak −1.2 dBFS] | demo-studio |
| 2026-12-10 | approved (final cut: draft 2, watched by the user, approved as is) | user |
| 2026-12-10 | uploaded (https://youtu.be/EpPlRbPLl48; unlisted; verified logged-out) | demo-studio |
