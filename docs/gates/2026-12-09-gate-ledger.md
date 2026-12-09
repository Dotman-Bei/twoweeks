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
| G4 | **Deploy TwoWeeks + HiringPolicy to Aevum**, ops:8 step 3, spec §7 defaults (FEE_BPS 100, BUDGET 1.2, MAX_RATE 0.002/s, MIN_NOTICE 300 s, EXPIRY 14 days, 3 strikes). | A | preflight | Bash, `contracts/`: first a **simulation without `--broadcast`**, then `OWNER=… AGENT=… LP=… forge script script/Deploy.s.sol --rpc-url aevum --private-key "$OWNER_PRIVATE_KEY" --sender $OWNER --broadcast --legacy --slow`. Writes `deployments/44005.json`. `git rev-parse HEAD` is recorded as the deploy commit. The broadcast cache (`contracts/broadcast/`) is git-ignored and never committed. | — | Testnet; ≈0.005 tQDAY. A used deployment cannot be rerun (spec §7). | pending (needs G3) |
| G5 | **Scripted run on Aevum**, ops:8 step 4: `pnpm --filter agent e2e` (≈7 min). Must end `E2E PASS` and write `deployments/44005-run.json`. | A | preflight | Bash (background run, then read the log). No `git pull` between G4 and G5, so the run's recorded `deployCommit` equals the deploy commit. | — | Peak 1.85 tUSD8 in the contracts. If it fails midway: G6, then redeploy (G4) and rerun (G5); each retry is a fresh consent from you. | pending (needs G4) |
| G6 | **Recycle**, ops:8 step 5: `pnpm --filter agent recycle`. Must end `RECYCLE DONE`. | A | preflight | Bash. Returns the LP/agent/Ada/Ben tUSD8 and tQDAY to the burner owner. | — | Testnet; leftovers stay in the burner owner for a Demo Day re-run (14 Dec). | pending (needs G5) |
| G7 | **Evidence gate + commit + push**, ops:8 step 6–7: the manifest's `node -e …` check must print `AEVUM RUN OK <n> txs <commit>`. Commit `deployments/44005.json` + `deployments/44005-run.json` with message `chore(deploy): Aevum testnet deployment and scripted-run evidence`, then `git pull --rebase` and push. | A | preflight | Bash, `git`. Before the commit: `git status` must show only those two files staged; `contracts/broadcast/` and `agent/.env` must not appear. | — | None (public addresses + tx hashes only). Afterwards the orchestrator pulls, re-runs the gate and marks ops:8 done. | pending (needs G6) |

### Closing: listed only, not runnable in this pass

| # | Gate | Tier | Pass | Tool plan | Human moment | Risk note | Status |
|---|---|---|---|---|---|---|---|
| C1 | **Vercel project + production deploy** (ship:13 step 1): root `web`, static export `out`, Node 22, env `NEXT_PUBLIC_NETWORKS=aevum`, `NEXT_PUBLIC_TWOWEEKS_AEVUM`, `NEXT_PUBLIC_POLICY_AEVUM`, `NEXT_PUBLIC_DEPLOY_BLOCK_AEVUM` (from `deployments/44005.json`), `NEXT_PUBLIC_REPO_URL`, optional `NEXT_PUBLIC_WC_PROJECT_ID`. | B (C under this pass's grants) | closing | With Chrome granted later: the Vercel dashboard. Otherwise you do it; I hand you the exact field values. | Your Vercel login (tollgate S13 not probed); importing the GitHub repo. | Public env values only. Needs ops:8 done (G7) and ship:12 (README). | pending |
| C2 | **Flip the repo public** (ship:13 step 2): `gh repo edit Dotman-Bei/twoweeks --visibility public --accept-visibility-change-consequences`. | A | closing | `gh`. First `gh auth status` (acting account must be `Dotman-Bei`) and the tracked-secret scan `git ls-files \| grep -iE '\.env$\|\.env\.local$\|private\|secret\|keystore'` (expect none), plus a history scan for committed keys. | — (its own consent; irreversible in practice) | Irreversible once indexed. The scan comes first. | pending |
| C3 | **ship:13 gate**: `PUBLIC` + `200` from `$LIVE_URL/app`, then the orchestrator's commit `chore(release): live on Vercel, repository public` (allow_empty). | A | closing | `gh`, `curl`. | — | None. | pending (needs C1, C2) |
| C4 | **Demo video** (required by DoraHacks: `mandatory_video_link`). | — (not mine) | closing | **demo-studio (Step 2.5)** produces and uploads it and resolves `demo video URL` in the submission draft. This ledger only logs the dependency. | demo-studio's own upload consent. | Without it the submission pauses. | dependency: demo-studio |
| C5 | **Resolve the `TBD-post-build:` lines** in `docs/gates/submission-draft.md` (+ README): addresses, deploy commit, run tx links, the `BelowGuarantee` / `NotEmployer` ×2 / refusal / advance tx links, live URL, repo-public. | A | closing | Bash, from `deployments/44005*.json`. **Outside this pass's commit scope**: needs your explicit scope grant in the closing pass, or the orchestrator/demo-studio does it. | — | None. | pending (needs G7, C1, C2, C4) |
| C6 | **Fill the DoraHacks BUIDL form** (https://dorahacks.io/hackathon/qday/detail): name, one-liner, description, track *Payroll and Vesting*, `github_url`, `demo_url`, `demo_video_url`, **logo** (an image asset is **not yet produced**: open item for the brand/design step), **tags** (e.g. `layer2:QDay` under infrastructure; event tags AI / Stablecoin / Payments), **`links[]`** (explorer tx links from `44005-run.json`, the deploy-commit tree link). Save as a platform draft. | B (C under this pass's grants) | closing | `claude-in-chrome`, if you grant it in the closing pass; identity re-read of the logged-in DoraHacks account first. Otherwise I prepare a paste-ready sheet and you fill the form. | Your logged-in DoraHacks session; confirm your registration (runsheet item 1). | Opening the form creates a platform draft. | pending |
| C7 | **Final Submit on DoraHacks**: its own consent, separate from C6. | C | closing | — | **Yours:** press Submit before 2026-12-11 08:00 UTC. | Irreversible-ish; the deadline is firm. | pending |
| C8 | *(optional, post-Demo Day)* Return the burner owner's leftover tUSD8/tQDAY to an address you name. | A | closing | Bash `cast send --legacy` from the burner. | You give a receiving address (a public address only). | Testnet; zero value. Not before 14 Dec (a re-demo needs the funds). | pending (optional) |

## Recommended order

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
