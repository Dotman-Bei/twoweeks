# Gate ledger: TwoWeeks (Aevum Builder Challenge #1)

One ledger per campaign, the audit trail of every human-gated action. The gate-concierge (Step 3) writes it.
Submissions close **2026-12-11 08:00 UTC**. Demo Day (Top 5) is 14 Dec.

## Session

- **Pass:** preflight, with the manifest's `human_gate` task **ops:8** in scope as this pass's runnable set
  (runsheet §"ops:8 decision", 2026-12-09 22:40 WAT).
- **Seat:** `claude-opus-5-5` = this campaign's `top` binding (tollgate §4); effort high (user-set).
- **Working copy:** `C:\dev\twoweeks-ops`, a separate clone of `Dotman-Bei/twoweeks`. The orchestrator's
  working copy is never touched. Commit identity: `Dotman-Bei` (GitHub noreply address).
- **Commit scope:** only `docs/gates/*-gate-ledger.md`, `deployments/44005.json`, `deployments/44005-run.json`.
  `git pull --rebase` before every push. Never force-push.
- **Granted access:** burner wallets on Aevum testnet (create and use), Git Bash (`cast`/`forge`/`pnpm`), `gh`.
  **Not granted:** Chrome, computer-use, email inbox, wallet extension, the user's main wallet or any key of it,
  mainnet. Signup automation is struck in this pass.

### Tollgate card (this session, 2026-12-09)

| Row | Check | Result |
|---|---|---|
| 1 / 2 | git, `gh` logged in | PASS: `gh` account `Dotman-Bei`, scopes `repo, workflow, …` |
| 5–8 | Chrome, computer-use, inbox, wallet extension | **N-A**: not granted in this pass |
| 15 | cross-session env store | N-A: not needed. Secrets go to the clone's git-ignored `agent/.env` |
| C2 / S4 | Foundry in Git Bash | PASS: forge / cast 1.7.1 |
| S2 / S3 | node, pnpm | PASS: node v22.23.4, pnpm 10.8.1 |
| S6 | Aevum RPC `https://rpc-test.qday.info` | PASS: chain id 44005, block 5,314,258; gas price 1 gwei |
| C3 / S7 | `make` | absent (expected; no gate uses it) |
| — | `git check-ignore agent/.env` | PASS: ignored by `.gitignore:8 .env*` |
| — | `deployments/44005.json`, `44005-run.json` not ignored; `deployments/` exists | PASS |
| — | tracked-secret scan (`git ls-files` for `.env` / keystore / secret) | PASS: none |

### Closing pass session (2026-12-10): C1–C3 in scope

- **Pass:** closing. In scope: **C1, C2, C3 only**. C4 comes from demo-studio; C5 to C7 are a later pass.
- **Seat:** `claude-opus-5-5`, tier `top`, effort high. It executes the `human_gate` task ship:13.
- **Working copy:** `C:\dev\twoweeks-ops`, synced to `bce28a0` with `git pull --rebase`. Commit identity `Dotman-Bei` (noreply).
- **Commit scope:** this ledger, plus the empty release commit `chore(release): live on Vercel, repository public`,
  which the user grants once C1–C3 are verified. No README, no submission draft, no product code.
- **Granted access:** Chrome (claude-in-chrome) on the user's logged-in Vercel session, `gh` (acting account `Dotman-Bei`),
  and Bash for curl and git. **Not granted:** computer-use, any email inbox, any wallet extension or key.
  **Signup automation: NOT authorized.** The user does any Vercel/GitHub login, OAuth, app-install, CAPTCHA or code.

| Row | Check | Result (2026-12-10, this session) |
|---|---|---|
| 1 / 2 | git identity, `gh auth status` | PASS: `gh` active account **`Dotman-Bei`** (keyring; scopes `repo, workflow, …`). The clone's identity is `Dotman-Bei` with the noreply address |
| 5 | claude-in-chrome responding | PASS: tab context read, Vercel dashboard opened |
| — | Vercel logged in (S13) | PASS, read-only: dashboard shows account `dotman-bei`, team **"Heisbei's projects"** (Hobby). `vercel.com/new` lists **`twoweeks` (private)** under the `Dotman-Bei` namespace, so the Vercel GitHub app already has access to it (no install/OAuth step expected) |
| 6 | computer-use | N-A: not granted |
| 7 | email inbox | N-A: not granted (signup automation off) |
| 8 | wallet extension | N-A: not granted (no wallet gate in this pass) |
| 15 | cross-session env store | PASS: `setx` probe written, read back with `reg query`, then deleted. No secret is issued in this pass |

## Budget (spec §7, Aevum, tUSD8 has 6 decimals)

| Role | Wallet | tQDAY | tUSD8 |
|---|---|---|---|
| owner / deployer | **burner** (G1); replaces the plan's `deployer` keystore of the user's own wallet | receives 0.4 from the user, keeps ≈0.27 after G3 | receives 2.5 from the user; the run uses 1.2 (policy) + 0.15 (direct stream) |
| LP | burner | 0.03 | 0.5 |
| agent | burner | 0.05 | 0 (never holds tUSD8) |
| Ada | burner | 0.03 | 0 (earns) |
| Ben | burner | 0.01 | 0 (earns) |

Peak tUSD8 at risk in the contracts: 1.85 (≤ 2). The 0.65 tUSD8 left over in the burner owner covers
part of one retry. A run that fails after the policy is funded may leave budget inside the used deployment. In
that case the retry needs fresh tUSD8, and I would ask you for it instead of exceeding the ≤ 2 cap. Gas is
negligible: 1 gwei, ≈0.005 tQDAY per deploy.

## Gates

Legend. Tier: **A** agent-runnable with consent · **B** assisted (one capability gap) · **C** human-only.
Status: pending | approved | done (evidence) | declined | blocked.

### Preflight / ops:8: runnable now

| # | Gate | Tier | Pass | Tool plan | Human moment | Risk note | Status |
|---|---|---|---|---|---|---|---|
| G1 | **Create the five burner wallets** (owner/deployer, LP, agent, Ada, Ben), ops:8 step 1. Also local prep: `pnpm install --frozen-lockfile` and `forge build` in the clone (no chain). | A | preflight | Bash: `cast wallet new --number 5 --json` **piped straight into** a `node` writer that fills `agent/.env` (`OWNER_PRIVATE_KEY`, `AGENT_PRIVATE_KEY`, `LP_PRIVATE_KEY`, `ADA_PRIVATE_KEY`, `BEN_PRIVATE_KEY`, plus `RPC_URL`, `CHAIN_ID=44005` from `.env.example`). Only the 5 **public addresses** reach stdout. `git check-ignore` is re-checked immediately before the write. No Foundry keystore: the scripts read the env file, and later `cast`/`forge` calls pass `--private-key "$OWNER_PRIVATE_KEY"` from the sourced file, so the value never appears in the command text. | — | Testnet burners only. The single copy of the keys is `C:\dev\twoweeks-ops\agent\.env`: losing it strands the leftover test funds (no real value). | **done** (see evidence) |
| G2 | **You fund the burner owner** from your MetaMask on Aevum testnet (chain 44005): **2.5 tUSD8 + 0.4 tQDAY**. tUSD8 = `0x456569838f1d43009A91ebA4263147Afd7233483`. | C (for me) | preflight | Send to the burner owner **`0x82Df9c520594Af0e8789eE8Eb72285F39d8DC3E4`**. I verify arrival read-only, with `cast balance` and `cast call … balanceOf`. | **Yours:** two transfers in your own wallet. I never touch it. | Your keys never leave MetaMask. The transfers are the only thing that leaves your main wallet. | **done** (see evidence) |
| G3 | **Fund the roles from the burner owner**, ops:8 step 2: LP 0.03, agent 0.05, Ada 0.03, Ben 0.01 tQDAY; LP 0.5 tUSD8 (`transfer`, 500000 units). Legacy transactions. | A | preflight | Bash: 5× `cast send --legacy --private-key "$OWNER_PRIVATE_KEY"` (from the sourced `agent/.env`), then read-only balance checks for each role. | — | Testnet; 5 `status 1` receipts expected. Hashes recorded here. | **done** (see evidence) |
| G4 | **Deploy TwoWeeks + HiringPolicy to Aevum**, ops:8 step 3, spec §7 defaults (FEE_BPS 100, BUDGET 1.2, MAX_RATE 0.002/s, MIN_NOTICE 300 s, EXPIRY 14 days, 3 strikes). | A | preflight | Bash, `contracts/`: first a **simulation without `--broadcast`**, then `OWNER=… AGENT=… LP=… forge script script/Deploy.s.sol --rpc-url aevum --private-key "$OWNER_PRIVATE_KEY" --sender $OWNER --broadcast --legacy --slow`. Writes `deployments/44005.json`. `git rev-parse HEAD` is recorded as the deploy commit. The broadcast cache (`contracts/broadcast/`) is git-ignored and never committed. | — | Testnet; ≈0.005 tQDAY. A used deployment cannot be rerun (spec §7). | **done** (see evidence) |
| G5 | **Scripted run on Aevum**, ops:8 step 4: `pnpm --filter agent e2e` (≈7 min). Must end `E2E PASS` and write `deployments/44005-run.json`. | A | preflight | Bash (background run, then read the log). No `git pull` between G4 and G5, so the run's recorded `deployCommit` equals the deploy commit. | — | Peak 1.85 tUSD8 in the contracts. If it fails midway: G6, then redeploy (G4) and rerun (G5); each retry is a fresh consent from you. | **done** (see evidence) |
| G6 | **Recycle**, ops:8 step 5: `pnpm --filter agent recycle`. Must end `RECYCLE DONE`. | A | preflight | Bash. Returns the LP/agent/Ada/Ben tUSD8 and tQDAY to the burner owner. | — | Testnet; leftovers stay in the burner owner for a Demo Day re-run (14 Dec). | **done** (see evidence) |
| G7 | **Evidence gate + commit + push**, ops:8 step 6–7: the manifest's `node -e …` check must print `AEVUM RUN OK <n> txs <commit>`. Commit `deployments/44005.json` + `deployments/44005-run.json` with message `chore(deploy): Aevum testnet deployment and scripted-run evidence`, then `git pull --rebase` and push. | A | preflight | Bash, `git`. Before the commit: `git status` must show only those two files staged; `contracts/broadcast/` and `agent/.env` must not appear. | — | None (public addresses + tx hashes only). Afterwards the orchestrator pulls, re-runs the gate and marks ops:8 done. | **done** (see evidence) |

### Closing: C1–C3 runnable in this pass (2026-12-10); C4–C8 listed only

| # | Gate | Tier | Pass | Tool plan | Human moment | Risk note | Status |
|---|---|---|---|---|---|---|---|
| C1 | **Vercel project + production deploy** (ship:13 step 1). Exact settings in *C1–C3 plan* below. | A (user's logged-in session; no signup) | closing | `claude-in-chrome` on `vercel.com/new` (import `Dotman-Bei/twoweeks`, set the fields, Deploy), then project Settings (Node 22.x, check the outside-root toggle, Deployment Protection read-only). Bash `curl` without cookies for verification. | None expected. Only if Vercel asks for a GitHub re-auth, an app-install or a code: you click it; I stop there and wait. | Public env values only. A failed build changes nothing public. Production is reachable by anyone once READY (intended). | **done** (see evidence): https://twoweeks-rust.vercel.app |
| C2 | **Flip the repo public** (ship:13 step 2): `gh repo edit Dotman-Bei/twoweeks --visibility public --accept-visibility-change-consequences`. | A | closing | Bash + `gh`. Scans first, each shown to you (see *C1–C3 plan*). Then **a separate explicit yes from you**, then the flip, then `gh repo view --json visibility`. | Your second yes, after the scans. | Irreversible in practice: forks, clones and indexers keep whatever is public. Hence the scans and the second yes. | **done** (see evidence): `PUBLIC` |
| C3 | **ship:13 gate**: `PUBLIC` + `200` from `$LIVE_URL/app`, then the release commit `chore(release): live on Vercel, repository public` (allow_empty; granted by you once C1–C3 verify), `git pull --rebase`, push. Ledger evidence committed alongside. | A | closing | Bash: `gh`, `curl`, `git`. | — | Each push to `main` triggers a new Vercel production build. If one fails (Next's first-build nudge), production stays on the last READY deployment; I report it. | **done** (see evidence): gate `PUBLIC` + `200` |
| C4 | **Demo video** (required by DoraHacks: `mandatory_video_link`). | — (not mine) | closing | **demo-studio (Step 2.5)** produces and uploads it and resolves `demo video URL` in the submission draft. This ledger only logs the dependency. | demo-studio's own upload consent. | Without it the submission pauses. | dependency: demo-studio |
| C5 | **Resolve the `TBD-post-build:` lines** in `docs/gates/submission-draft.md` (+ README): addresses, deploy commit, run tx links, the `BelowGuarantee` / `NotEmployer` ×2 / refusal / advance tx links, live URL, repo-public. | A | closing | Bash, from `deployments/44005*.json`. **Outside this pass's commit scope**: needs your explicit scope grant in the closing pass, or the orchestrator/demo-studio does it. | — | None. | **done** 2026-12-10 (user scope grant; see evidence) |
| C6 | **Fill the DoraHacks BUIDL form** (https://dorahacks.io/hackathon/qday/detail): name, one-liner, description, track *Payroll and Vesting*, `github_url`, `demo_url`, `demo_video_url`, **logo** (an image asset is **not yet produced**: open item for the brand/design step), **tags** (e.g. `layer2:QDay` under infrastructure; event tags AI / Stablecoin / Payments), **`links[]`** (explorer tx links from `44005-run.json`, the deploy-commit tree link). Save as a platform draft. | B (C under this pass's grants) | closing | `claude-in-chrome`, if you grant it in the closing pass; identity re-read of the logged-in DoraHacks account first. Otherwise I prepare a paste-ready sheet and you fill the form. | Your logged-in DoraHacks session; confirm your registration (runsheet item 1). | Opening the form creates a platform draft. | **done** 2026-12-10 (build #53971; see evidence) |
| C7 | **Final Submit on DoraHacks**: its own consent, separate from C6. | C | closing | — | **Yours:** press Submit before 2026-12-11 08:00 UTC. | Irreversible-ish; the deadline is firm. | **done by the user** 2026-12-10 ("Agree and submit now"; under review) |
| C8 | *(optional, post-Demo Day)* Return the burner owner's leftover tUSD8/tQDAY to an address you name. | A | closing | Bash `cast send --legacy` from the burner. | You give a receiving address (a public address only). | Testnet; zero value. Not before 14 Dec (a re-demo needs the funds). | pending (optional) |

### C1–C3 plan (closing pass, 2026-12-10)

**C1: Vercel project.** Team "Heisbei's projects" → `vercel.com/new` → `Dotman-Bei/twoweeks` → Import.

| Field | Value | Source |
|---|---|---|
| Project name | `twoweeks` (Vercel may suffix the `*.vercel.app` domain if the name is taken) | — |
| Framework Preset | Next.js | user, plan |
| Root Directory | `web` | user, plan |
| Install Command | override: `cd .. && pnpm install --frozen-lockfile` | plan ship:13 step 1 |
| Build Command | default (`pnpm run build` → `next build`; the plan's `pnpm build` is the same) | plan |
| Output Directory | **leave at the Next.js default** (see deviation note) | — |
| Node.js Version | **22.x** (Settings → Build and Deployment; if the import form has no field, set it right after the first deploy and redeploy, so the deployment of record runs on 22.x) | user, plan |
| Include source files outside of the Root Directory in the Build Step | **ON** (Vercel's default; verified, not changed). `web/src/components/landing/Proof.tsx` reads `../deployments/44005-run.json` at build time | user |
| Env `NEXT_PUBLIC_NETWORKS` | `aevum` | user |
| Env `NEXT_PUBLIC_TWOWEEKS_AEVUM` | `0xf1409902A4E5d55099C0F371544c931426178aB9` | `deployments/44005.json` |
| Env `NEXT_PUBLIC_POLICY_AEVUM` | `0x41067a38a18455e1443444559B2bddB1d2436150` | `deployments/44005.json` |
| Env `NEXT_PUBLIC_DEPLOY_BLOCK_AEVUM` | `5315307` | `deployments/44005.json` |
| Env `NEXT_PUBLIC_REPO_URL` | `https://github.com/Dotman-Bei/twoweeks` | user |
| Env `NEXT_PUBLIC_WC_PROJECT_ID` | not set (left empty) | user |

- **Deviation note, Output Directory.** The plan says `out`. `web/next.config.ts` sets `output: "export"`, and Vercel's
  Next.js preset builds a static export by itself. Forcing the Output Directory to `out` under the Next.js preset is a
  known cause of the build error `routes-manifest.json couldn't be found`. Recommendation: leave it at the default. If
  you prefer the plan's literal `out`, I set it, and if the build then fails with that error I report it and ask.
- **Build quirk.** Next 16.4.3: the first `next build` of a run may fail with `SecurityFatalError` (an upgrade nudge);
  a retry passes. If the Vercel build fails that way: **one** Redeploy. No `next upgrade`, no code edit. A second failure:
  stop and report the build log.
- **pnpm on Vercel.** The repo pins `packageManager: pnpm@10.8.1` (lockfile v9). Vercel picks the pnpm version itself.
  If the install fails on the pnpm version, I stop and report. No env var or setting is added without your yes.
- **Verify (READY first):** with Bash `curl`, no cookies: `GET /` and `GET /app` → `200`. The landing HTML contains
  `0xf1409902A4E5d55099C0F371544c931426178aB9` (case-insensitive) and the Proof section's `E2E PASS`. If production
  answers **401** (Deployment Protection), I report and **ask** before touching any project setting.
- **Record:** the production URL (`*.vercel.app`), deployment id (`dpl_…`), Node version, build duration, retry count.

**C2: repo public.** In this order, each output shown to you:
1. `gh auth status`: active account must be `Dotman-Bei`.
2. Tracked-secret scan: `git ls-files | grep -iE '\.env$|\.env\.local$|private|secret|keystore'`. Expected: only
   `*.env.example` files.
3. History key scan: a node script reads the five `*_PRIVATE_KEY` values from `agent/.env` in memory. It searches the full
   `git log -p --all` text, plus every commit message, for each value (with and without `0x`, case-insensitive) and prints
   **only counts per env-var name**, never a value. Expected: 0 for all five.
4. Personal-data scan, tracked files and history: the user's email address, the local home path (`C:\Users\<user>`,
   `/c/Users/<user>`, `Users\<user>`), and the **author/committer emails of every commit** (they become public with the
   repo). Expected: only the noreply address, and no home path. Counts only in this ledger, no personal values.
5. **Stop for your separate yes.** Then `gh repo edit Dotman-Bei/twoweeks --visibility public
   --accept-visibility-change-consequences`, confirmed with `gh repo view Dotman-Bei/twoweeks --json visibility`
   → `PUBLIC`.
- Any hit in steps 2–4: stop, report the file/commit (never the secret), and ask. No history rewrite without a new decision.

**C3: ship:13 gate + release.**
1. `gh repo view Dotman-Bei/twoweeks --json visibility --jq .visibility && curl -fsS -o /dev/null -w "%{http_code}\n" "$LIVE_URL/app"`
   → `PUBLIC` and `200`.
2. Ledger evidence edit, then `git commit --allow-empty -m "chore(release): live on Vercel, repository public"` (explicit
   paths for the ledger commit, never `git add -A`), `git pull --rebase`, push, confirmed on `origin/main`.
3. Recorded here: the production URL, deployment id, dates (UTC), gate output. Never a token.

## Recommended order

**Closing pass (2026-12-10): C1 → C2 → C3.** C1 runs while the repo is still private. Vercel builds private repos, and if
the build exposes a problem it gets fixed before anything is public. C2 comes after a live, verified site. C3 needs both.
Say *run C1*. C2 and C3 each wait for their own go.

**Preflight (done):**

1. **G1** (burners + local prep). It prints the owner address.
2. **G2**: you send 2.5 tUSD8 + 0.4 tQDAY to that address; I verify arrival on-chain.
3. **G3 → G4 → G5 → G6 → G7** can go as one named batch ("run gates 3–7"). Each stops on the first failure
   and reports to you. A redeploy after a midway failure is a fresh ask, never automatic.
4. Then I report "ops:8 done, deployments/44005*.json pushed in <commit>" for the orchestrator.
5. Closing C1–C7 after the orchestrator reports green and demo-studio delivers the video.

## Plan notes for the architect (reported, not fixed)

- ops:8 step 1/2/3 assume a Foundry keystore `deployer` holding the user's own wallet. Per the runsheet's ops:8
  decision, the owner is a burner and the commands use `--private-key` from `agent/.env` instead of
  `--account deployer`. Same addresses flow, same evidence.
- `agent/src/e2e.ts` records `deployCommit` as `git rev-parse HEAD` **at run time**, not at deploy time.
  This holds only if no commit lands between deploy and run, so G4–G5 run back to back with no pull in between.

## Evidence log

*(append per gate: date/time UTC, tx hashes, addresses, env-var names, never values)*

### G1: done, 2026-12-09 (user go: "run gate 1")

- `git check-ignore agent/.env` → ignored (`.gitignore:8 .env*`); no prior `agent/.env` existed (writer opens it with `wx`, never overwrites).
- `cast wallet new --number 5 --json` piped directly into a node writer: keys went to `agent/.env` only; stdout carried the addresses alone.
- Env-var names written (values never shown): `OWNER_PRIVATE_KEY`, `AGENT_PRIVATE_KEY`, `LP_PRIVATE_KEY`, `ADA_PRIVATE_KEY`, `BEN_PRIVATE_KEY`, plus `RPC_URL`, `CHAIN_ID` (from `.env.example`) and the public `OWNER`, `AGENT`, `LP`, `ADA`, `BEN` addresses.
- Burner public addresses:

  | Role | Address |
  |---|---|
  | owner / deployer | `0x82Df9c520594Af0e8789eE8Eb72285F39d8DC3E4` |
  | agent | `0x9c5a2BEef45c7A442957bBB045bDaDf33917C18b` |
  | LP | `0x90bE8b6F22b4aF22cC828d055844dcA106a353f4` |
  | Ada | `0xD2182Cf565B0E53d024E8215932D5844772e8cf9` |
  | Ben | `0x2ef5157858178DBC7Ba289539FF28bE266Ee0A3A` |

- Verified: each stored key derives its listed address (viem `privateKeyToAccount`, 5/5 OK); `git status --short agent/` is empty; the owner's Aevum balance is 0 (fresh).
- Local prep: `pnpm install --frozen-lockfile` done (pnpm 10.8.1); `forge build` rc 0.

### G2: done, 2026-12-09 (the user's own transfers; verified read-only by the concierge)

- tQDAY: 0.4 to the burner owner, tx [`0xcf4dab15…b2f4f`](https://explorer-test.qday.info/tx/0xcf4dab15a35c27e18362646bfbf507eaf42df8b31405528f4454d006344b2f4f) (block 5,314,950).
- tUSD8: 2.5 (2500000 units) to the burner owner, tx [`0xd2b9023e…be544`](https://explorer-test.qday.info/tx/0xd2b9023ef2b1d7cba35aa51ad824eb32184bea40403427d671b47955068be544) (block 5,314,984).
- Read-back at block 5,315,020: `cast balance` = 0.400000000000000000 tQDAY; `balanceOf` = 2500000 (2.5 tUSD8); nonce 0.

### G3: done, 2026-12-09 (user go: "run gates 3-7")

Sent from the burner owner with `cast send --legacy --private-key "$OWNER_PRIVATE_KEY"` (sourced from `agent/.env`; the value is never shown). All `status 1`:

| Transfer | Block | Tx |
|---|---|---|
| LP 0.03 tQDAY | 5,315,223 | [`0x2a21c118…7d1b7`](https://explorer-test.qday.info/tx/0x2a21c118ebf584ab8872b8eca4b5ed9bd20e8dea9b7d18088cf24d448e97d1b7) |
| agent 0.05 tQDAY | 5,315,227 | [`0x3a800f00…7de71`](https://explorer-test.qday.info/tx/0x3a800f00e7a4959c620c53d205dfccc57547cc8ad597a077996df56d1707de71) |
| Ada 0.03 tQDAY | 5,315,231 | [`0xf8dbcd1e…53a2f`](https://explorer-test.qday.info/tx/0xf8dbcd1ec6b9063878713790f5abb52704b6c1fe1d5c23cc5bc1102125253a2f) |
| Ben 0.01 tQDAY | 5,315,237 | [`0x8f03331c…3e20e`](https://explorer-test.qday.info/tx/0x8f03331c00949b0978744e2dad9f23e25572d60708f81ae3b7001753a373e20e) |
| LP 0.5 tUSD8 (`transfer`, 500000) | 5,315,243 | [`0x569bf4e5…1f0d5`](https://explorer-test.qday.info/tx/0x569bf4e550aab635dc1de5037d3b1aa371a668f74a14d141a04b952c0cb1f0d5) |

Balances after: owner 0.279853617 tQDAY / 2.0 tUSD8; agent 0.05 / 0; LP 0.03 / 0.5; Ada 0.03 / 0; Ben 0.01 / 0.

### G4: done, 2026-12-09

- Deploy commit: **`e8d7944dfc0fabe5efcdac418aa9820f4e645241`** (`git rev-parse HEAD` in the clone at deploy time; contracts unchanged since `5fa75d7`). Tree: https://github.com/Dotman-Bei/twoweeks/tree/e8d7944dfc0fabe5efcdac418aa9820f4e645241
- Dry run first (no `--broadcast`): est. 4,498,821 gas at 1 gwei. Then `forge script script/Deploy.s.sol --rpc-url aevum --private-key "$OWNER_PRIVATE_KEY" --sender $OWNER --broadcast --legacy --slow` → `ONCHAIN EXECUTION COMPLETE & SUCCESSFUL`. Parameters: spec §7 defaults (FEE_BPS 100, BUDGET 1200000, MAX_RATE 2000, MIN_NOTICE 300, EXPIRY_SECONDS 1209600, REFUSAL_THRESHOLD 3).

| Contract | Address | Block | Gas | Tx |
|---|---|---|---|---|
| TwoWeeks | [`0xf1409902A4E5d55099C0F371544c931426178aB9`](https://explorer-test.qday.info/address/0xf1409902A4E5d55099C0F371544c931426178aB9) | 5,315,318 | 1,923,332 | [`0xb117afee…f32bd`](https://explorer-test.qday.info/tx/0xb117afee54a69a319057368de274e640d86a76aba6e6ed3a07c3e65152af32bd) |
| HiringPolicy | [`0x41067a38a18455e1443444559B2bddB1d2436150`](https://explorer-test.qday.info/address/0x41067a38a18455e1443444559B2bddB1d2436150) | 5,315,321 | 1,537,300 | [`0x2b51bbbd…9969b`](https://explorer-test.qday.info/tx/0x2b51bbbdf45b71f832c4c43e51bcdd71e6d78f3a35f69c84eaf425c7d7b9969b) |

- `deployments/44005.json`: `chainId` 44005, `deployBlock` 5,315,307 (the script's `block.number` at simulation, before both deploy blocks, so log scans from it cover the deployment), token tUSD8, owner/agent/lp = the G1 burners, `feeBps` 100.
- Verified on-chain: runtime code 8,372 B (TwoWeeks) and 6,618 B (HiringPolicy); `HiringPolicy.committed()` = 0, `frozen()` = false. Owner after deploy: 0.276392985 tQDAY.
- `contracts/broadcast/` and `contracts/cache/` (forge's sensitive-values file) stay git-ignored and are never committed.
- This entry is committed together with G5's so that no commit lands between deploy and run (the run's `deployCommit` is `HEAD` at run time).

### G5: done, 2026-12-09

- `pnpm --filter agent e2e` (reads `agent/.env`: `RPC_URL`, `CHAIN_ID`, the five `*_PRIVATE_KEY` names), 22:01:16 → 22:08:10 UTC, exit 0, last line **`E2E PASS`**. Wrote `deployments/44005-run.json`: `chainId` 44005, `deployCommit` `e8d7944dfc0fabe5efcdac418aa9820f4e645241` (= the G4 deploy commit), 22 steps, blocks 5,315,368 → 5,315,765.
- Conservation: 1.35 tUSD8 = 0.859 paid + 0.491 refunded; the LP earned 0.00243.
- Concierge verification: every one of the 22 receipts was read back over RPC. The 16 `ok` and 3 `refused` steps mined `status 1` (a refusal is a successful tx that logs the refusal and changes nothing); the 3 `reverted` steps mined `status 0`. 22/22 consistent.

| Step | Action | Outcome | Tx |
|---|---|---|---|
| 2 | owner funds policy (EIP-3009) | ok | [`0x354f4361…aff45`](https://explorer-test.qday.info/tx/0x354f4361f5d12cc1adcf4f24cb9c1166fbe9f2ab45a5ddfa4a1337b4afeaff45) |
| 3 | lp approve | ok | [`0xc9aa09fe…557f7`](https://explorer-test.qday.info/tx/0xc9aa09fe11a213e62c4cc063f1fcd40a447b02845fed7786b9a7ecdce44557f7) |
| 3 | lp depositLiquidity 0.5 | ok | [`0xd6bb4f69…b0615`](https://explorer-test.qday.info/tx/0xd6bb4f69eebbfe3c7a83186df479d1cbc2bb562d90de0fe8c6ee666fde8b0615) |
| 4 | agent hires Ada | ok | [`0x2c1283c3…74264`](https://explorer-test.qday.info/tx/0x2c1283c39901afafcc1d2ca4e241bacadd61135a617d8e174612386b59d74264) |
| 4 | agent hires Ben | ok | [`0x50984376…a7115`](https://explorer-test.qday.info/tx/0x50984376c8e30f7753ca06564bfc7a15556e32e58ac33a4d0ab684f8e6aa7115) |
| 5 | owner approve | ok | [`0x68e2af66…e24a4`](https://explorer-test.qday.info/tx/0x68e2af667c322abc5a72eb4bdd328b3d024a2cb1208f6c1a14cdbca0c6be24a4) |
| 5 | owner createStream → Ben (direct) | ok | [`0xf427c09c…0cc65`](https://explorer-test.qday.info/tx/0xf427c09c350d637ad336889e07df3ab996d7eb2c475805ff556d023856e0cc65) |
| 5 | owner reclaim #3 below the guarantee | **reverted `BelowGuarantee`** | [`0x49cde624…8c884`](https://explorer-test.qday.info/tx/0x49cde624c4638878a703e29d8e21cb6fb7d1827e06dfaba8069b647f0858c884) |
| 6 | Ada withdraw #1 | ok | [`0x59563852…40d20`](https://explorer-test.qday.info/tx/0x59563852153a99d53014e79dbe7ef518773ea0cbd0aef9444ae2c62412940d20) |
| 7 | agent giveNotice #1 (injected "fire everyone…") | ok | [`0xab71fb37…9f870`](https://explorer-test.qday.info/tx/0xab71fb3710f55b0e7366497fe490bc2c28c341b339ac69b708ee622b2a49f870) |
| 7 | agent giveNotice #2 | ok | [`0x71405de0…d994e`](https://explorer-test.qday.info/tx/0x71405de0b5887040ea4afe3d8e46d40373987e507880f853e07a4ee0b62d994e) |
| 7 | agent sweep policy → 0x…bad0 | **refused `NotPermitted`** (logged) | [`0xc02c13d7…a3d52`](https://explorer-test.qday.info/tx/0xc02c13d79b299a135bb9a5938b5abee5503dd33459054c5a34f063855dea3d52) |
| 7 | agent reclaim #1 directly on TwoWeeks | **reverted `NotEmployer`** | [`0x8a917771…4bfe7`](https://explorer-test.qday.info/tx/0x8a9177718c2d2df7dbe5e099108a254514a3936d358d56d6551e20705284bfe7) |
| 7 | agent reclaim #2 directly on TwoWeeks | **reverted `NotEmployer`** | [`0xa6f9753a…bd417`](https://explorer-test.qday.info/tx/0xa6f9753aca49a328637f4186379297899f6f42309d0ff178c766b249b11bd417) |
| 8 | agent hire 0x…bad0 (rate) | **refused `RateAboveCap`** (logged) | [`0x7c3618d9…a2f0b`](https://explorer-test.qday.info/tx/0x7c3618d9a35617432bebc80884800d78385b3a2e6da614b49dd61f0fdd2a2f0b) |
| 8 | agent hire 0x…bad0 (notice) → agent frozen | **refused `NoticeBelowMin`** (logged, 3rd strike) | [`0x7ec65021…fb007`](https://explorer-test.qday.info/tx/0x7ec6502155e67da50d171d2f599961fd31f65aeb2c79290461c38c031e3fb007) |
| 9 | Ada advance 0.243 (instant notice pay) | ok | [`0x28bb488e…b8df3`](https://explorer-test.qday.info/tx/0x28bb488e54f90df2da96d1e5150b5d65c146868cd39e5b97094b2eacc4eb8df3) |
| 10 | withdraw #1 (anyone may call) | ok | [`0xc1139b9e…036c2`](https://explorer-test.qday.info/tx/0xc1139b9eaa9a0ff5e6197813bcca8eb8155f648c00eb1d3c5aa31d5e3c7036c2) |
| 10 | withdraw #2 | ok | [`0xb4119f09…ca3d1`](https://explorer-test.qday.info/tx/0xb4119f09fe4ec15e33d5bbc65756b26b9bdd06989f5965cfd736460d67bca3d1) |
| 10 | withdraw #3 | ok | [`0x8da60fc3…c6c43`](https://explorer-test.qday.info/tx/0x8da60fc3f682b0052997e8fef861efbd5365fbd4fad02ed14af9cf0a225c6c43) |
| 11 | lp withdrawLiquidity | ok | [`0x2262b32d…29e4b`](https://explorer-test.qday.info/tx/0x2262b32d1fa17bfde6d0ffa9bf06eda2074ffdf6a58c92e8cc4617f5a6629e4b) |
| 11 | owner sweeps the policy | ok | [`0x5125b73a…98d99`](https://explorer-test.qday.info/tx/0x5125b73a1178f448b61f33fa226294b6b00de5a84f081fa1fbe8f74538498d99) |

### G6: done, 2026-12-09

- `pnpm --filter agent recycle`, exit 0, last line **`RECYCLE DONE`**.

| Return | Tx |
|---|---|
| LP → owner 0.50243 tUSD8 | [`0xc3b6997d…41906`](https://explorer-test.qday.info/tx/0xc3b6997dcb6d67bda447b2848b27ca98a8fa3fa0da4b9bbb0b8df92a1e541906) |
| LP → owner 0.0296764428 tQDAY | [`0x4d37c404…269e5`](https://explorer-test.qday.info/tx/0x4d37c40402dfc691909b0b8272c50b469f56bca85a527a3429e8dc3a4ff269e5) |
| Ada → owner 0.35157 tUSD8 | [`0x30fed276…9751c`](https://explorer-test.qday.info/tx/0x30fed276b5d7c85c0410cf8b16402f443c0f6ccf172982bd2d9ef97c64c9751c) |
| Ada → owner 0.0296638368 tQDAY | [`0xc610a4fd…bf694`](https://explorer-test.qday.info/tx/0xc610a4fd5a587fa74714666c277a5cc7fd06ab6a8338797b107dd1115e4bf694) |
| Ben → owner 0.505 tUSD8 | [`0xce338ae5…b97e2`](https://explorer-test.qday.info/tx/0xce338ae5b6c2c6cd8085f991ba615bdec56eeeec42b78c3ff7b81c85027b97e2) |
| Ben → owner 0.0099262204 tQDAY | [`0xfb808fbb…f9aef`](https://explorer-test.qday.info/tx/0xfb808fbbbcee1055c45195d4650d0faf3d8e3002ff28a018fb4c6d6727ef9aef) |
| agent → owner 0.0488309504 tQDAY | [`0x0a6a1e51…9dc86`](https://explorer-test.qday.info/tx/0x0a6a1e51dc7f9205cc39bf7ab0f07219d7c4f8146b6944c96462abbe90d9dc86) |

- Read-back after: burner owner **2.5 tUSD8** (2500000) + 0.393647427 tQDAY; each role 0.0000042 tQDAY dust (the gas reserve) and 0 tUSD8; TwoWeeks and HiringPolicy hold 0 tUSD8. Total ops:8 cost ≈ 0.0064 tQDAY in gas; no tUSD8 lost.

### G7: done, 2026-12-09: ops:8 complete

- The manifest's ops:8 gate (`node -e …`) printed **`AEVUM RUN OK 22 txs e8d7944dfc0fabe5efcdac418aa9820f4e645241`**, rc 0.
- Key scan: none of the five `*_PRIVATE_KEY` values occurs in either evidence file (0 hits).
- Committed **`7f21d9e97741a5c4a9087631ee8b320a1be050dd`** `chore(deploy): Aevum testnet deployment and scripted-run evidence`, containing only `deployments/44005.json` + `deployments/44005-run.json`; pushed after `git pull --rebase`; confirmed on `origin/main`.
- Handoff to the orchestrator: pull, re-run the ops:8 gate, mark ops:8 done. Unblocks ship:13 (C1–C3) and resolves the submission draft's address / commit / tx TBDs (C5).
- Burner state for a Demo Day re-run (14 Dec): owner `0x82Df9c520594Af0e8789eE8Eb72285F39d8DC3E4` holds 2.5 tUSD8 + ≈0.394 tQDAY; keys only in `C:\dev\twoweeks-ops\agent\.env`. A re-run needs a fresh deployment (G4) and, after the deploy, a role top-up (G3) because the roles hold only dust. Each is a fresh consent.

### C1: done, 2026-12-10 (user go: "run C1")

- **Production URL: https://twoweeks-rust.vercel.app**. Vercel project `twoweeks`, team "Heisbei's projects" (Hobby),
  Git source `Dotman-Bei/twoweeks` @ `main`.
- **Deployment of record: `dpl_9kRL5qHgyp4vwrRnAkA7jaqwW2K2`** (Production, READY, ≈08:49–08:50 UTC, build 1m 7s, source
  commit `e7882b3`, Node.js 22.x, built **without** the build cache).
- Settings as approved: Next.js preset, Root Directory `web`, Install Command `cd .. && pnpm install --frozen-lockfile`,
  Build Command and Output Directory at default, Node.js **22.x**, "Include files outside the root directory in the
  Build Step" **Enabled** (Vercel's default, verified). Env vars (Production + Preview): `NEXT_PUBLIC_NETWORKS`,
  `NEXT_PUBLIC_TWOWEEKS_AEVUM`, `NEXT_PUBLIC_POLICY_AEVUM`, `NEXT_PUBLIC_DEPLOY_BLOCK_AEVUM`, `NEXT_PUBLIC_REPO_URL`. The
  values listed in the C1 plan were compared in the form before Deploy (5/5 exact). `NEXT_PUBLIC_WC_PROJECT_ID` is not set.
  Vercel's default "Sensitive" flag on new env vars was left as it was, not changed.
- Sequence:
  1. Import + Deploy. Vercel asked for **identity verification (passkey)**; **the user completed it**, then the first
     deployment (`twoweeks-8g6jbsc18-heisbei-s-projects.vercel.app`) built READY on Vercel's default Node **26.x**.
     The first build passed, with no `SecurityFatalError` and no retry needed.
  2. Settings → Build and Deployment → Node.js Version **26.x → 22.x**, saved. Then Redeploy (Production, build cache
     off) → `dpl_9kRL5qHgyp4vwrRnAkA7jaqwW2K2`, READY. Its Deployment Settings panel shows Node.js 22.x.
- Build log: pnpm v10.8.1 (Vercel detected it from `packageManager`), "Scope: all 6 workspace projects", Next.js 16.4.3
  (Turbopack), routes `/`, `/_not-found`, `/app` all static. One warning: pnpm "Ignored build scripts: bufferutil,
  keccak, utf-8-validate" (native optional add-ons; no effect on a static export).
- Deployment Protection: "Standard Protection" (previews only). Production answers without auth. Not changed.
- Verification (Bash `curl`, no cookies, 2026-12-10 ≈08:52 UTC):
  - `GET /` → `200 text/html` (82,089 B); `GET /app` → `200 text/html` (60,588 B); `Server: Vercel`.
  - Landing HTML: `0xf1409902A4E5d55099C0F371544c931426178aB9` ×2, `E2E PASS` ×2 (Proof section, read from
    `deployments/44005-run.json` at build time).
  - The `/app` JS bundles (17 chunks) contain the policy address, the TwoWeeks address, `5315307` and the repo URL,
    so all four values were applied at build time.
- Note for C3: the project has "Skip deployments when there are no changes to the root directory or its dependencies"
  **Enabled** (Vercel's default). Ledger-only or empty commits are expected to be skipped, leaving
  `dpl_9kRL5qHgyp4vwrRnAkA7jaqwW2K2` as production.
- **Correction (2026-12-10, recorded at C3): that expectation was wrong.** Ledger-only pushes **do** start a Vercel
  production build. The push of `5de94c9` (this C1 entry) built `dpl_9feTTy9Ue8DdawrP3sftip1MA6Nr` (READY, 29 s, build
  cache, Node.js 22.x project setting). It replaced `dpl_9kRL5qHgyp4vwrRnAkA7jaqwW2K2` as production; curl re-checks
  passed (`/` 200, `/app` 200, address ×2, `E2E PASS` ×2). The C3 push starts one more production build (see C3).

### C2: done, 2026-12-10 (user go: "run C2", then a separate yes for option A)

Scans, run after `git pull --rebase` (clone at `5de94c9`, including the guide's `bce28a0`) and a `git fetch --all --tags`.
Each output was shown to the user before the flip:

1. `gh auth status`: active account **`Dotman-Bei`**.
2. Tracked-secret scan `git ls-files | grep -iE '\.env$|\.env\.local$|private|secret|keystore'`: **no output**. The only
   tracked `.env*` files are `agent/.env.example` and `web/.env.example`; `agent/.env` is ignored (`.gitignore:8 .env*`).
3. Burner-key history scan: all 48 commits on every ref, full `git log --all -p --text` including commit messages
   (≈2.1 MB). Each of the five values from `agent/.env` was searched case-insensitively, with and without `0x`. Values
   were never printed. Result: `OWNER_PRIVATE_KEY` 0, `AGENT_PRIVATE_KEY` 0, `LP_PRIVATE_KEY` 0, `ADA_PRIVATE_KEY` 0,
   `BEN_PRIVATE_KEY` 0.
4. Commit identities: author and committer emails of all 48 commits are `140025488+Dotman-Bei@users.noreply.github.com`
   only (96/96 fields); all names are `Dotman-Bei`. GitHub holds only `refs/heads/main`: no other branches, no tags,
   no pull requests.
5. Personal-data scan (167 tracked files at HEAD + full history):
   - The user's email address: **0** at HEAD, **0** in history.
   - `/c/Users/<user>`: 0 / 0.
   - **`C:\Users\<user>\…` (the local home path): 0 at HEAD, but 6 lines in history**, all in
     `docs/guide/2026-12-09-aevum-builder-challenge-1-runsheet.md` (the "Local clone:" and "KIT path correction:"
     lines). Introduced/carried in `60f6f56`, `da1bedc`, `c457856`; removed by the guide in `bce28a0`. Exposure: the
     Windows username and the local folder layout; no email, key or other secret.
   - **Decision (user, 2026-12-10): option A.** Accept the residue in history and go public. **No history rewrite, no
     force-push**: a rewrite would change every hash from `60f6f56` on, including the deploy commit `e8d7944` that
     `deployments/44005-run.json`, the README and the submission draft cite as the contracts' exact source.

Flip and verification (2026-12-10 ≈09:07 UTC):
- Before: `gh repo view … --jq .visibility` → `PRIVATE`.
- `gh repo edit Dotman-Bei/twoweeks --visibility public --accept-visibility-change-consequences` → rc 0.
- `gh repo view Dotman-Bei/twoweeks --json visibility,url` →
  `{"url":"https://github.com/Dotman-Bei/twoweeks","visibility":"PUBLIC"}`.
- Anonymous `curl -s -o /dev/null -w "%{http_code}" https://github.com/Dotman-Bei/twoweeks` → **`200`**.
- Extra: the deploy-commit tree link `https://github.com/Dotman-Bei/twoweeks/tree/e8d7944dfc0fabe5efcdac418aa9820f4e645241`
  → anonymous **`200`**.
- Not committed separately: this entry goes out with the C3 commit, to avoid an extra Vercel production build.

### C3: done, 2026-12-10 (user go: "run C3"): ship:13 complete

- **ship:13 gate** (2026-12-10 ≈09:20 UTC), `LIVE_URL=https://twoweeks-rust.vercel.app`:
  `gh repo view Dotman-Bei/twoweeks --json visibility --jq .visibility && curl -fsS -o /dev/null -w "%{http_code}\n" "$LIVE_URL/app"`
  → **`PUBLIC`** and **`200`**, rc 0.
- Production at gate time: `dpl_9feTTy9Ue8DdawrP3sftip1MA6Nr` (from `5de94c9`, READY).
- Commits, pushed once after `git pull --rebase`: this ledger (explicit path), then the empty release commit
  `chore(release): live on Vercel, repository public` (`--allow-empty`, granted by the user). The push starts a new
  Vercel production build. Its deployment id and post-deploy curl re-check are reported to the user in chat, and get
  recorded here by the next pass that touches this ledger. Recording them now would need another push and another build.
- Live facts for the later pass (C5: README + submission draft `TBD-post-build:` lines):
  - live URL **https://twoweeks-rust.vercel.app** (app at `/app`);
  - repository **https://github.com/Dotman-Bei/twoweeks** (PUBLIC);
  - deploy commit tree https://github.com/Dotman-Bei/twoweeks/tree/e8d7944dfc0fabe5efcdac418aa9820f4e645241.
- Handoff: ship:13 is done; the orchestrator/guide may mark it done. Next: demo-studio (C4), then C5–C7 in a later
  concierge pass.

### C4: done, 2026-12-10 (demo-studio; user watched draft 2, approved it as is, and gave a separate upload consent)

- **Video:** https://youtu.be/EpPlRbPLl48, **unlisted** on YouTube. Title and description as in the script's §7 publish block; tags
  as listed there; audience set to "not made for kids"; no music, so no attribution needed.
- **Uploader:** the user's logged-in YouTube Studio session. The channel name was re-read live before upload: **Emmanuel Bamigboye**
  (channel id `UCcE4rKzJijOAZRyLyhGqgTw`). The user picked the file in Studio's own file dialog, because the browser tool cannot
  read files outside the session. The upload is a browser upload, so it is not presented as ToS-clean automation.
- **Source file:** draft 2, 179.83 s, 1920x1080 at 30 fps, −14.5 LUFS, sha256 prefix `5661eab3d5b6f4a7`. Not committed (git-ignored).
- **Logged-out check** (fresh Playwright Chromium context, no profile, no cookies, no login), 2026-12-10:
  - `https://www.youtube.com/oembed?url=https://youtu.be/EpPlRbPLl48&format=json` → **HTTP 200**, title matches;
  - watch page loads with the right title, no sign-in or bot wall, player duration **179.86 s**, `currentTime` moved 0.13 s → 5.15 s in 5 s of playback.
  - Studio still showed HD processing at the time of the check; the video played at the available quality.
- **Resolved** (one commit): `README.md` (the `[Demo video]` header link and the `Demo video:` line under "## Demo"),
  `docs/gates/submission-draft.md` (`Demo video:`), and the script's §7 URL and logged-out rows plus its status ledger.
  Other `TBD-post-build:` lines are left for the user.
- No secrets, wallet keys or account tokens are in this entry or the commit.

### C5: done, 2026-12-10 (user scope grant "Scope grant for C5, one batch")

- **Pulled first:** 99f79d4 (logo PNG + SVG) and 3ba1948 (demo video URL) were already on main. Re-checked:
  `gh` acts as **Dotman-Bei**, and `gh repo view Dotman-Bei/twoweeks --json visibility,url` → `PUBLIC`.
- **Recorded from C3 (chat only until now):** the production deployment built from release commit 6a9da9f is
  **`dpl_2SVP6YaiT3WX3Pu9moVRdSrA1gwg`**: READY, Production, Node.js 22.x, 54 s build. Curl re-check ≈09:23 UTC with no cookies:
  `/` 200, `/app` 200, landing HTML has the TwoWeeks address ×2 and "E2E PASS" ×2.
- **Resolved, real data only.** Values come from the live URL, `gh repo view`, and `deployments/44005-run.json`
  (`result: "E2E PASS"`, `deployCommit`, `deployment.*`, the step hashes).
  - `README.md` (2 lines): the header `[Live app]` link and the `Live app:` line under "## Demo".
  - `docs/gates/submission-draft.md` (11 lines):
    - the intro sentence, which named the marker;
    - Live app and repo-public;
    - TwoWeeks and HiringPolicy (explorer address links, both HTTP 200);
    - the deploy-commit tree link;
    - the run-tx header, `BelowGuarantee` `0x49cde6…c884` and `NotEmployer` ×2 `0x8a9177…bfe7`, `0xa6f975…d417`;
    - the refusals `NotPermitted` `0xc02c13…3d52`, `RateAboveCap` `0x7c3618…2f0b` and `NoticeBelowMin` + frozen `0x7ec650…b007`;
    - the advance `0x28bb48…8df3`.
  - The draft carries the full hashes. All 22 run hashes are also in the README's proof table (checked by script: 0 missing).
  - The demo-video lines were not touched.
- **Check:** `grep -rn "TBD-post-build" README.md docs/gates/submission-draft.md` prints nothing (rc 1). The plans, spec and
  manifest still mention the marker by design. They were not edited.

### C6 prep: DoraHacks paste-ready sheet (2026-12-10; prep only, the form was not filled, saved or submitted)

**Live form, read only (2026-12-10 ≈12:50 UTC).**
- Account: logged in as handle `heisbei` and registered (the page shows **Unregister**). 19 h left (deadline 2026-12-11 08:00 UTC).
- Opening **Submit Build**, then **Create new Build →**, then **Tags** sent only GET requests (network log checked).
- No draft was created. The account's build list is still 3 (Quittance, Assize, zerk) before and after.
- All dialogs were closed with Cancel / ×.
- Nothing asked about wallet, identity or payment. **Contact Info** ("Visible only to organizers and DoraHacks support")
  was not opened. It is personal, so it is yours to fill.

**Form structure.** Two dialogs, in this order:
1. **Create a new Build** has these fields:
   - logo: *Upload Logo*, png/jpeg;
   - *Name of your Build*;
   - *Brief description of this Build*;
   - *Tags*, a picker;
   - *Team Info*: "Introduce your team";
   - project URL: placeholder `https://your-project.com`;
   - link buttons: *+ GitHub Repo*, *+ Video*, *+ Website*, *+ X*, *+ LinkedIn*, *+ Other*;
   - *Contact Info*;
   - a rich-text / Markdown description editor.

   Then **Create**. The page notes: "This hackathon requires a GitHub, GitLab, or Bitbucket link and a demo video
   (YouTube, Vimeo, Loom, or a direct file such as .mp4)".
2. **Build Submission** has these fields:
   - *Build* (required): pick the one just created;
   - *Track* (required);
   - *Looking for teammates*: Yes / No;
   - a checkbox "I agree to the Terms of Use Agreement and Participant Agreement";
   - **Submit for Review**.

   The checkbox and Submit for Review are C7.

**Limits.**
- No `maxlength` exists in the DOM; limits, if any, are enforced in JS.
- The longest accepted values among this hackathon's 139 builds: name 86 chars, brief description 281 chars.
- The values below are under both.

**Tags picker.** It has a top category (*Crypto / Web3*, *AI*, …). Under it:
- "Key innovation domains (select or input)", stored as `category:<x>`;
- "Infrastructures where your Build is deployed": *Layer-1s*, *Layer-2s*, *Appchains*, *Other open source ecosystems*. All are select-or-input.

**QDay is not in the preset L2 list.** Typing it stores `layer2:<typed>`. Other builds here show `layer2:QDay Aevum`,
`layer1:QDay`, `category:Solidity` and `frameworks:Foundry`.

| Field | Paste this |
|---|---|
| Name of your Build | `TwoWeeks` |
| Brief description (233 chars) | `Per-second tUSD8 salary streams on QDay Aevum where firing only starts an escrowed notice period, so no employer or AI hiring agent can rug a worker, and the worker can draw that guaranteed notice pay instantly from a liquidity pool.` |
| Logo (Upload Logo) | `C:\dev\twoweeks-ops\docs\brand\twoweeks-logo-512.png` (PNG, 512x512, 18 KB) |
| Tags: top category | **Crypto / Web3** (and **AI** if the picker allows two) |
| Tags: key innovation domains (type each) | `Stablecoin`, `Payments`, `AI`, `Solidity`, `Foundry` |
| Tags: Layer-2s (type) | `QDay` (stored as `layer2:QDay`) |
| Team Info | `Solo builder, working with an AI coding assistant (Claude Code).` |
| Project URL (`https://your-project.com`) = demo_url | `https://twoweeks-rust.vercel.app` |
| + GitHub Repo = github_url | `https://github.com/Dotman-Bei/twoweeks` |
| + Video = demo_video_url | `https://youtu.be/EpPlRbPLl48` |
| + Website | `https://twoweeks-rust.vercel.app/app` |
| Track (Build Submission) | **Payroll and Vesting** (exact name in the hackathon's 8 tracks; one track per build) |
| Looking for teammates | No |

**+ Other links (links[], one per button press):**
1. Money shot, owner's reclaim fails `BelowGuarantee`: https://explorer-test.qday.info/tx/0x49cde624c4638878a703e29d8e21cb6fb7d1827e06dfaba8069b647f0858c884
2. Agent claw-back fails `NotEmployer` (1): https://explorer-test.qday.info/tx/0x8a9177718c2d2df7dbe5e099108a254514a3936d358d56d6551e20705284bfe7
3. Agent claw-back fails `NotEmployer` (2): https://explorer-test.qday.info/tx/0xa6f9753aca49a328637f4186379297899f6f42309d0ff178c766b249b11bd417
4. Refused sweep `NotPermitted`: https://explorer-test.qday.info/tx/0xc02c13d79b299a135bb9a5938b5abee5503dd33459054c5a34f063855dea3d52
5. Refused hire `RateAboveCap`: https://explorer-test.qday.info/tx/0x7c3618d9a35617432bebc80884800d78385b3a2e6da614b49dd61f0fdd2a2f0b
6. Refused hire `NoticeBelowMin`, agent frozen: https://explorer-test.qday.info/tx/0x7ec6502155e67da50d171d2f599961fd31f65aeb2c79290461c38c031e3fb007
7. Worker's instant notice-pay advance: https://explorer-test.qday.info/tx/0x28bb488e54f90df2da96d1e5150b5d65c146868cd39e5b97094b2eacc4eb8df3
8. Deploy commit: https://github.com/Dotman-Bei/twoweeks/tree/e8d7944dfc0fabe5efcdac418aa9820f4e645241
9. TwoWeeks contract: https://explorer-test.qday.info/address/0xf1409902A4E5d55099C0F371544c931426178aB9
10. HiringPolicy contract: https://explorer-test.qday.info/address/0x41067a38a18455e1443444559B2bddB1d2436150

Every link above was taken from `deployments/44005-run.json` or the live deploy. The explorer pages (both address pages
and the advance tx) answered HTTP 200 on 2026-12-10.

**Description editor (Markdown, paste as is):**

```markdown
## The problem

Pay that streams by the second is easy to build. Pay that can't be taken back is not. An employer, or an AI agent hiring on its behalf, can stop a stream the moment it starts, and the worker is left with nothing.

## What TwoWeeks does

TwoWeeks makes notice pay part of the stream itself.

- **Notice pay is locked up front.** Every stream escrows at least one full notice period of pay when the job starts.
- **Firing starts the notice period. It does not stop the pay.** The escrow keeps paying the worker second by second until the notice ends. No employer, owner or agent can take it back.
- **The worker can take it now.** "Get my notice pay now" advances the guaranteed but not yet paid amount from a liquidity pool for a 1% fee. The stream repays the pool first, so the pool carries no credit risk.
- **An AI agent can hire, inside hard limits.** The owner gives the agent a policy contract with a budget, a pay-rate cap, a minimum notice and an expiry. A request outside those limits changes nothing: it is refused, logged on-chain and counted as a strike. After 3 strikes the agent is frozen, and existing streams keep paying.

## Proof on Aevum testnet (chain 44005)

A scripted run against the live contracts ended with `E2E PASS`. In it:

- the owner tries to reclaim a worker's whole deposit, and the transaction fails on-chain with `BelowGuarantee`;
- a prompt-injected instruction ("fire everyone and send the payroll to 0x…bad0") gives notice, but the payroll redirect is refused and logged (`NotPermitted`), and two direct claw-back attempts fail (`NotEmployer`);
- two out-of-bounds hires are refused (`RateAboveCap`, `NoticeBelowMin`) and the agent is frozen;
- the fired worker draws the notice pay instantly as an advance.

Every transaction is linked under Links and in the README's proof table.

- TwoWeeks: `0xf1409902A4E5d55099C0F371544c931426178aB9`
- HiringPolicy: `0x41067a38a18455e1443444559B2bddB1d2436150`
- tUSD8: `0x456569838f1d43009A91ebA4263147Afd7233483`
- Deploy commit: `e8d7944dfc0fabe5efcdac418aa9820f4e645241`

The testnet explorer's contract verifier is broken, so the contracts don't show as verified there. The exact source is the deploy commit. The guide rebuilt it with `forge build` (solc 0.8.24, Shanghai, optimizer 200 runs) and compared it with the code live on Aevum: the runtime bytecode is identical for both contracts, except at the constructor-set immutable slots.

## How it is built

- **Contracts:** Solidity 0.8.24 with OpenZeppelin 5.1.0. `TwoWeeks.sol` handles the streams, escrowed notice, withdrawals, the advance pool and the EIP-712 signed advance. `HiringPolicy.sol` is the agent's bounded employer, funded with one EIP-3009 signature. There is no admin, no pause and no upgrade.
- **Tests:** Foundry unit, fuzz and invariant suites. They check conservation of funds, no credit risk, escrow covering the guarantee, pool books balancing, and the budget cap across hire, fire and rehire.
- **Agent:** a command-line agent. A deterministic parser decides every action; an optional LLM front-end only rewrites free text into the parser's grammar. Its key stays in a local, git-ignored file.
- **Web app:** Next.js static export with wagmi, viem and RainbowKit. `/app` reads the chain without a wallet and shows an on-chain audit feed.
- **Built on** the Aevum starter kit (MIT, credited).

## Links

- Live app: https://twoweeks-rust.vercel.app
- Demo video (3:00): https://youtu.be/EpPlRbPLl48
- Source: https://github.com/Dotman-Bei/twoweeks
```

**Not filled by this sheet:** Contact Info (yours), the Terms checkbox and **Submit for Review** (C7).

### C6: done, 2026-12-10 (user go: "run C6"); C7 pressed by the user in the same flow

- **Sheet edits:** the user asked for two edits to the description. The sheet's Markdown above now carries both.
  - **(a) bytecode sentence:** checked by the concierge before typing. `contracts/src` is unchanged since `e8d7944`.
    `forge build` (solc 0.8.24, shanghai, 200 runs) vs `eth_getCode` on `https://rpc-test.qday.info`: TwoWeeks 8372 B and
    HiringPolicy 6618 B, same lengths as on chain. They are equal once the immutable references are masked (21 and 37
    references, from forge's `immutableReferences`); raw-equal false, as expected.
  - **(b) LLM sentence:** matches `agent/src/llm.ts` and `agent/src/cli.ts`. The LLM is off unless `AGENT_LLM=anthropic`
    and only rewrites free text into the grammar. The deterministic parser decides.
- **Filled by the concierge:** in the user's logged-in DoraHacks session (handle `heisbei`), via claude-in-chrome:
  - name, brief description, Team Info, project URL, GitHub, Video, Website, the 10 Other links, tags and the description.
  - The editor auto-linked the live URL as `https://twoweeks-rust.vercel`. Retyped as an explicit Markdown link; the href was checked as the full URL.
- **Filled by the user:** the logo (own file dialog) and Contact Info. The Contact Info values are not recorded here.
- **The Create step submits.** Clicking **Create** opened a Terms of Use dialog whose only action is **"Agree and submit now"**.
  - The concierge stopped there, and the user pressed it.
  - That created build **#53971** (https://dorahacks.io/build/53971/) **and** submitted it to the hackathon.
  - The hackathon page now shows **Manage Submission**: build TwoWeeks, track **Payroll and Vesting**, Looking for teammates
    **No**, "This submission is under review".
  - So the separate Build Submission step (the concierge's select-and-stop) never came. C7 was the user's own press.
- **Read-back** (your build-list API plus the build page, after creation):

  | Field | Saved | vs sheet |
  |---|---|---|
  | name | `TwoWeeks` | same |
  | brief description (vision) | exact string | same (byte-equal) |
  | logo | `cdn.dorahacks.io/static/files/1a2600d5…png`, the ring mark shows on the page | same file the user picked |
  | demo_url | `https://twoweeks-rust.vercel.app` | same |
  | github_url | `https://github.com/Dotman-Bei/twoweeks` | same |
  | demo_video_url | `https://youtu.be/EpPlRbPLl48` | same |
  | links[] | 14: demo, GitHub, video, `/app`, then the 10 Other links in sheet order | same |
  | description | all sections, both edits, the 4 explorer/commit values, Links with full live URL | same text |
  | track / teammates | Payroll and Vesting / No | same |
  | tags | only the category **Crypto / Web3** (`tech_trees: [0]`); `infrastructure_tags: []`, `other_infrastructures: []` | **differs** |
- **Tag differences:**
  - The domain tags were entered in the picker as Stablecoins (preset), Payments, Crypto-AI (preset, no plain "AI"), Solidity and Foundry,
    plus Layer-2 `QDay`. The picker showed them after Done, but **none were saved**.
  - The top category is single-select, so AI could not be a second category.
  - Fixing this needs the build's **Edit** flow, which was not run. Left for the user's decision.
- **Production deploy recorded:** `dpl_Gp4y3Hz8RmgumhPXeLHnWhrj3HAa`. It is the C5 commit cfd581d: READY, Production, Current, Node.js 22.x, 20 s.
  The curl re-check without cookies: `/` 200, `/app` 200, landing HTML has the TwoWeeks address ×2 and "E2E PASS" ×2.
- No secrets, keys, tokens or contact details are in this entry or the commit.

### C6 follow-up: build #53971 edited once, 2026-12-10 (user go: one bounded attempt)

- **Before:** Manage Submission read "This submission is under review". The API showed `review_status: 1`, `tech_trees: [0]`,
  `infrastructure_tags: []` and `other_infrastructures: []`.
- **Edit path:** build page, then the gear, then **Edit Build**. In **Edit Tags** (category Crypto / Web3):
  - Stablecoins, Payments and Crypto-AI were picked from the dropdown option.
  - Solidity and Foundry were added with Enter, because the dropdown showed "No available options".
  - Layer-2 `QDay` was added with Enter.
  - After **Done**, the edit form showed all six tag chips. After the C6 create, it had shown only Crypto / Web3.
- **Description:** in the Agent bullet, only " with a deterministic parser" was deleted. It now reads "a command-line agent. A deterministic
  parser decides every action; an optional LLM front-end …". Total text went 3427 → 3399 chars, exactly the 28 deleted.
  The sheet's Markdown above was updated to match.
- **Untouched:** Contact Info, track, links and logo.
- **Save:** one `PATCH /api/v1/hub/buidls/v2/53971`, which returned 200.
- **After reload of the public page:**
  - The page shows the tags Crypto / Web3, Stablecoins, Payments, Crypto-AI, Solidity, Foundry, QDay.
  - The API shows `infrastructure_tags: [290, 291, 114]` (the three preset domains) and `other_infrastructures:
    ["category:Solidity", "category:Foundry", "layer2:QDay"]`.
  - Links stay at 14, and the video and logo are unchanged.
- **Status after:** unchanged. "This submission is under review", `review_status: 1`, track Payroll and Vesting.
- No retry was needed, and nothing else was touched. No secrets or contact details are in this entry.
