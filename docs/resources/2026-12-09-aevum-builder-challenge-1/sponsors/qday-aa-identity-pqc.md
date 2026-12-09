# QDay ERC-4337, ERC-8004, PQC, x402: what is actually live on Aevum testnet

The guide flagged this as "the single biggest strategy unknown". Bottom line first, then evidence.
"Live probe" = a read-only RPC / HTTP call, 2026-12-09.

## Verdict table

| Component | Status on Aevum testnet (44005) | Official support | Confidence |
|---|---|---|---|
| **ERC-4337 bundler** | **LIVE**: `https://bundler.qday.info` answers `eth_chainId` → `0xabe5` and `eth_supportedEntryPoints` → `["0x0000000071727De22E5E9d8BAf0edAc6f37da032"]` | **Unsupported for the challenge.** Kit FAQ: "there's no officially supported bundler or paymaster … You can deploy your own ERC-4337 setup if you want to, but the team won't support or debug it." The docs say the Aevum endpoint "will be published" (not yet) | High (probe) / High (FAQ) |
| **EntryPoint v0.7** `0x0000000071727De22E5E9d8BAf0edAc6f37da032` | **Deployed** (16,035 B code; created via the Arachnid CREATE2 deployer) | same as above | High |
| EntryPoint v0.6 `0x5FF1…2789`, v0.8 `0x4337084D…f108`, v0.9 `0x43370900…D009` | **Not deployed** (no code) | — | High |
| **Kernel v3.1 factory** `0xaac5D4240AF87249B3f71BC8E4A2cae074A3E419` | **Code present** (989 B) at the canonical ZeroDev address | unsupported | Medium (address from ZeroDev's canonical list, not from QDay docs) |
| **Kernel ECDSA validator** `0x845ADb2C711129d4f3966735eD98a9F09fC4cE57` | **Code present** (1,819 B) | unsupported | Medium |
| Kernel v3.3 factory `0x2577507b…F2E9`, meta-factory `0xd703aaE7…42d5`, SimpleAccountFactory v0.7 `0x91E60e06…8985` | **Not deployed** | — | Medium |
| **Stablecoin paymaster** | **No Aevum address found.** The docs claim it is "live on the QDay Aevum testnet" but give no address. `qday-io/demo-paymaster` is configured for **Polygon Amoy** (`VITE_USD8_PAYMASTER_ADDRESS=0x8B91e0E473b976Cd1cC6274ca29e346BB4cBE156` on Amoy) | none | High that no address is published |
| **Session keys / "agent wallets"** | Docs claim "live", with **no addresses or modules published**. The Kernel v3.1 factory + ECDSA validator exist; a permission / session-key validator was **not** located | none | Medium |
| **ERC-8004 identity registry** | **Partially.** An unverified ERC-721 **"AgentIdentity" (symbol `AGENT`)** at `0xF45E7f39Caba1d2055f613970575a7e7069636Be` (EIP-1967 proxy → impl `0x57F5B243Fb3648973a8a7Dd53081F82F32135934`), **deployed by the same address that deployed tUSD8** (`0x94ef5d…9C05`, so QDay team), 54 holders. Not documented anywhere official. The canonical `0x8004…` vanity registries are **not** deployed. **No reputation registry found.** | Docs: "On-chain agent identity (ERC-8004) is part of the Phase 1.5 Enhanced Payment Network, whose mainnet deployment is scheduled for Q1 2027. Documentation will be published in the docs when it is available." (wiki FAQ 5.4) | Medium |
| **x402 facilitator** | Docs: "The x402 facilitator is live on the QDay Aevum testnet". **No URL published.** Not probed | none | Low |
| **PQ precompiles (ML-DSA-65 verify)** | **Not available**: "They are not available on Aevum testnet yet." Addresses are `address(0)` placeholders until Phase 2 (Aevum testnet 2027 Q2) | — | High |
| **`qday-pqc-sdk`** | Go library, off-chain only. Installable with Go 1.21+, CGO and liboqs 0.16. **This machine has no Go** (tollgate C4) | repo exists; **no LICENSE file** in the repo root (check before vendoring) | High |
| `@qday-io/sdk` / `@qday-io/cli` | "launch in Q1 2027 and are not yet published on npm" | — | High |

**Planning guidance (the extractor's synthesis of the facts above):**
- The officially blessed path is **EOA + tUSD8 + EIP-3009 gasless relayer** (the kit). "For budgets,
  limits, expiry and revoke, write them into your own contract" (kit FAQ). Most of the 114 builds did exactly this.
- A **real ERC-4337 smart account on Aevum is technically possible today**: bundler live, EntryPoint
  v0.7 deployed, Kernel v3.1 factory + ECDSA validator deployed. It is **unsupported**, so the architect
  must budget for the risk of debugging it alone. A paymaster would have to be self-deployed and funded with tQDAY,
  which the faucet limits make costly. Criterion 5 names "smart accounts, scoped session keys …" as native platform tooling.
- For Confirmation of Payee, the team-deployed `AgentIdentity` registry can be **read**. Its ABI is
  unverified. One build (payee-guard) calls `getAgentWallet(id)` / `ownerOf(id)` on it and refers to
  "agent ID 1857". Treat that as **secondary** and verify the ABI by `eth_call` before relying on it.
  Fallback used by several builds: an in-contract payee directory "as the challenge brief suggests" (WarungPay README).

## Evidence

### Bundler (`qday-io/qday-bundler`, Rust, fork of alchemyplatform/rundler, last push 2026-09-30)
- `bin/rundler/chain_specs/qday_testnet.toml` (verbatim):
  ```toml
  name = "QDay Testnet"
  id = 44005
  block_gas_limit = 30000000
  # Type-2 handleOps are accepted on QDay (verified on chain 2026-09-28).
  eip1559_enabled = true
  # cdk-erigon's debug_traceCall rejects a feeless call ("fee cap less than block base fee").
  trace_call_max_fee_per_gas = 1000000000000
  ```
- `deploy/server/compose.yml`: `bundler.qday.info → qday-bundler:3000`; `ENABLED_ENTRY_POINTS: v0.7`;
  `RPC_API: eth,rundler`; `RPC_CORSDOMAIN: *` ("Testnet: any browser dapp may call the bundler");
  `MIN_STAKE_VALUE` 0.1 QDAY ("FactoryStaker on QDay is staked 0.1 QDAY; Rundler's default (1 QDAY)
  would treat it as unstaked and reject every account-creating UserOperation");
  `USER_OPERATION_EVENT_BLOCK_DISTANCE: "999"`; "No auto-update … every restart drops pending UserOperations".
- Docs (wiki `knowledge/technical/04-developer-guide/08-erc-4337-development`) say QDay runs **Alto**,
  and `https://bundler.qday.io` (`.io`) is "the mainnet hostname, live at mainnet launch; the Aevum
  testnet endpoint will be published in the docs". The live testnet endpoint is **`bundler.qday.info`**
  (`.info`) and it runs **rundler** (per the repo), not Alto. **The docs and the repo disagree.** The probe settles the URL.
- `qday-io/alto` (TS, last push 2026-06-12): only generic local/e2e configs; no Aevum config found.
- Unverified team-adjacent contracts the tUSD8 deployer has called with 4337-shaped selectors
  (`handleOps` `0x765e827f`, `depositTo` `0xb760faf9`, `addStake`): `0xC6bd4359A158B6E99A86BEEF5c17AC7D83e43366`,
  `0x3CEc5D28cB15E36726996Ae8730D229865e9d791` (EIP-1967 proxy), `0x912d16cA83a1A14f0f236cE06A669f8982d6e036`,
  all CREATE2-deployed. **Unidentified, low confidence.** One may be the "FactoryStaker" or a team paymaster. Their EntryPoint v0.7 deposit reads 0.

### Kernel (`qday-io/kernel`, Solidity, ZeroDev Kernel fork, last push 2026-10-06)
- No QDay/44005 references or deployment files in the repo. Its test util names EntryPoint 0.9
  `0x433709009B8330FDa32311DF1C2AFA402eD8D009`, which is **not** deployed on Aevum. Use Kernel v3.1 with EntryPoint v0.7.

### ERC-8004
- Docs: FAQ §5.4 (quoted above). Ecosystem and why-qday pages describe agents registering "a
  verifiable onchain identity (ERC-8004)" as part of the vision.
- The track "Confirmation of Payee" requires "Integration with the ERC-8004 registry" (tracks.md).
- Prior builds: **WarungPay** README: "QDay's ERC-8004 registry is still in internal testing, so the
  name⇄address directory lives in the WarungPay contract itself, as the challenge brief suggests."
  **payee-guard** uses `0xF45E7f39…36Be` as "the live ERC-8004 agent registry". **aevum-agent-commerce**
  deployed its **own** `ERC8004AgentRegistry` at `0x4595b33f41723c6f70F60adf05A69c8D2AB978e2`.
  **PayWarrant** built an "ERC-8004-style" `PayeeRegistry`.
- Live probes on `0xF45E7f39…36Be`: `name()` → "AgentIdentity", `symbol()` → "AGENT", `totalSupply()`
  → reverts (not enumerable). Blockscout: ERC-721, 54 holders, unverified, creator `0x94ef5d…9C05`,
  creation tx `0xd0d664d6e13564d75569969baad972f0f39ea7f099d08fdde2cdd78afb1126db`.

### PQC (`qday-io/qday-pqc-sdk`, Go, last push 2026-12-05)
- Verbatim: "Go SDK for post-quantum **sign** and **verify**. It does not implement the algorithms
  itself: every `Generate` / `Sign` / `Verify` call goes through liboqs (C) via liboqs-go v0.16.0
  (ML-DSA / FIPS 204, SLH-DSA / FIPS 205, Falcon, and others)."
- Packages: `pqc/` (keygen, sign, verify, mnemonic, encodings), `examples/{sign,verify,mnemonic}`
  (BIP-39 mnemonic → ML-DSA key pair). `go run ./examples/sign -alg ML-DSA-65 | go run ./examples/verify -alg ML-DSA-65`.
- Requires `CGO_ENABLED=1`, liboqs **0.16.x** shared library + headers, and a `liboqs-go.pc` for
  pkg-config. Install docs cover only macOS (Homebrew), Linux (source build) and Docker. **No Windows path.**
- **Usable in a day?** Only via WSL/Linux or Docker plus a liboqs source build. With no on-chain verifier
  (Phase 2), PQ signatures can only be verified **off-chain** (or by a self-written Solidity
  verifier: prior builds "qID Agent Limits", "ForgeLattice Pay", "Countersign", "Hashgate", "QSafe" and
  "VERIGROUND" all took PQ angles, see `prior-art.md`). Alternatives in JS (e.g. `@noble/post-quantum`)
  are outside QDay's ecosystem and not evaluated here.

### x402
- Docs (`why-qday`): "The x402 facilitator is live on the QDay Aevum testnet". No facilitator URL is
  published in the wiki source. The kit warns that settling x402 on another chain "doesn't count".
  Prior builds "SpendLeash" (x402), "Aevum Clearing House" (x402 vouchers) and "Tab402" did x402-style flows on Aevum.
