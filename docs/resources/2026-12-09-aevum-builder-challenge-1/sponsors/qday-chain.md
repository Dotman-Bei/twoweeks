# QDay Aevum testnet: chain, tUSD8, faucet (architect's feasibility fuel)

"Live probe" = a read-only JSON-RPC / HTTP call made 2026-12-09 ~15:40 UTC from this machine.

## Network

| Field | Value | Source |
|---|---|---|
| Name | QDay Aevum Testnet | kit `packages/aevum/src/chain.ts` |
| Chain ID | **44005** (`0xabe5`) | live probe `eth_chainId` → `0xabe5` |
| RPC | `https://rpc-test.qday.info`: **HTTPS only, no WebSocket** | kit README. Live probe: a WS upgrade request returned HTTP 200, not 101 |
| Explorer | https://explorer-test.qday.info (Blockscout) | kit |
| Explorer API | `https://explorer-test.qday.info/api/v2/...` (Blockscout v2). **Plain curl works**, no WAF | live probe (`/stats`, `/addresses/<a>`, `/tokens/<a>`) |
| Gas token | tQDAY, 18 decimals | kit |
| Gas price | `eth_gasPrice` = `0x3b9aca00` = **1 gwei**. Explorer gas oracle shows 1.32 gwei | live probe |
| Block time | Explorer `/stats` `average_block_time: 1010` ms (~1 s). The bundler compose comment says "~50 min of receipt lookback at 3 s blocks", which disagrees: trust the live stat | live probe / `qday-bundler/deploy/server/compose.yml` |
| Head block | 5,292,841 (2026-12-09) | live probe |
| Chain activity | 203,492 total txs; 4,113 txs "today"; 15,252 addresses | explorer `/stats` |
| EVM version | **Shanghai**: no `MCOPY`, `TSTORE`/`TLOAD`, blob opcodes | kit README + `foundry.toml` |
| Tx type | Kit scripts and relayer send **legacy (type 0)**. The bundler chain spec says type-2 is accepted ("verified on chain 2026-09-28") | kit; `qday-bundler/bin/rundler/chain_specs/qday_testnet.toml` |
| Block gas limit | 30,000,000 (bundler chain spec) | qday-bundler |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11`. Code present (3,808 B) | kit + live probe |
| CREATE2 deployer (Arachnid) | `0x4e59b44847b379578588920cA78FbF26c0B4956C`. Code present | live probe |

### RPC / explorer limits (gotchas)

- **`eth_getLogs` max range: 1000.** Live probe: `toBlock - fromBlock = 1000` succeeded,
  `= 1001` returned `{"code":-32000,"message":"block range too large, max range: 1000"}`.
  Use the kit's `getLogsChunked` (step ≤ 1000) and store your deploy block.
- **No WebSocket.** `watchContractEvent` over WS won't connect. Poll over HTTPS (viem `http()`).
- **Explorer contract verification is broken**: "the explorer's verifier isn't working yet, so
  `forge verify-contract` will fail for now. Put your contract addresses and a link to the source
  (the exact commit) in your README and submission instead." (kit README). For when it returns:
  `forge verify-contract <address> src/Checkout.sol:Checkout --chain-id 44005 --verifier blockscout --verifier-url https://explorer-test.qday.info/api/`
  ⚠ This conflicts with the page's "verified source code" wording. Mitigate by linking the exact commit.
- **anvil hides Shanghai issues**: always run `--hardfork shanghai`. Don't use OpenZeppelin `*Transient` contracts.
- The local fork runs as chain **440050** on port **8555** (kit), so fork signatures can't replay on 44005.

## tUSD8 (the challenge stablecoin)

| Field | Value | Source |
|---|---|---|
| Address | **`0x456569838f1d43009A91ebA4263147Afd7233483`** | kit `contracts.ts`, wiki tokens page, live probe (code 1,496 B) |
| Type | USDC-style **FiatTokenV2** behind an **EIP-1967 proxy** | kit comment; explorer `proxy_type: eip1967` |
| `name()` / `version()` | "tUSD8" / "2" | live `eth_call` |
| `decimals()` | **6** | live `eth_call` |
| `totalSupply()` | 3,227,400 tUSD8 (2026-12-09) | live `eth_call` |
| EIP-712 domain | `{ name: "tUSD8", version: "2", chainId: 44005, verifyingContract: 0x4565…3483 }` | kit `tusd8Domain` |
| EIP-2612 | `permit` supported | kit README |
| EIP-3009 | `transferWithAuthorization`, `receiveWithAuthorization`, `authorizationState(address,bytes32)` | kit `eip3009Abi` |
| Deployer | `0x94ef5dB164e7BBf4149e298c5588C035Ea8E9C05` (QDay team deployer; also deployed the AgentIdentity registry) | explorer API |
| Master minter | `0x4d4b7031D35B74215bebe33F6AF6e682Ea99d0b1` (the kit impersonates it **on a local fork only**) | kit `Makefile` |

EIP-3009 typed data (verbatim from `packages/aevum/src/eip3009.ts`):
```ts
ReceiveWithAuthorization: [
  { name: "from", type: "address" }, { name: "to", type: "address" },
  { name: "value", type: "uint256" }, { name: "validAfter", type: "uint256" },
  { name: "validBefore", type: "uint256" }, { name: "nonce", type: "bytes32" },
]
```
Gotcha: use **`receiveWithAuthorization`** (only `to` = your contract can submit, so it can't be
front-run into a plain transfer), not `transferWithAuthorization`. Bind the nonce to the business
object (`keccak256(abi.encode(address(this), orderId))`, the kit's pattern).

Other tokens on Aevum (wiki `knowledge/reference/tokens.mdx`): WABEL `0x4668107253E28C2b569E76Edb14B1E88c3b93de1` (18),
WQDAY `0x915E807e7EC1665889172902781FB851202A54dF` (18). Not probed.

## Faucets (critical: see tollgate row C1)

| Faucet | Gives | Gate | Source |
|---|---|---|---|
| Discord `/faucet <address>` | **1 tQDAY + 5 tUSD8**, "once per Discord account and once per address" | join Discord, react ✅ in `#verify`. Kit: "No Ethereum mainnet balance needed." **Participants report** a **30-day minimum Discord account age** and phone verification (DoraHacks Q&A, 2026-11-30 → 12-09; secondary, unanswered) | kit README; Q&A |
| Web https://faucet.qday.info, **tQDAY tab** | **5 tQDAY** per claim, "Every 24 hours" | wallet connect. Mainnet-funds rule: the FAQ entry "Why do I need mainnet funds to claim?" exists, but its answer didn't render (gap) | Chrome, 2026-12-09 |
| Web faucet, **tUSD8 tab** | **"Claim 1 tUSD8 every 24 hours on QDAY Aevum testnet. No gas or signing needed; the recipient must hold ETH, USDT or USDC on Ethereum mainnet."** | mainnet balance. Q&A posts quote "≥0.0001 ETH or ≥1 USDT/USDC" (secondary) | Chrome, verbatim |
| Eligibility API | `GET https://faucet.qday.info/gasapi/eligibility?address=<addr>` → `{"eligible":true,"via":"eth"}` | read-only. Use it to pre-check a test address | live probe (burn address) |
| Docs widget (community.qday.io "Get testnet tokens") | tQDAY from a faucet **contract**, per-address on-chain cooldown; "needs a little gas", so get the first tQDAY from faucet.qday.info | — | wiki `guide/start/faucet.mdx` |
| Faucet contracts seen | `0xE5074CBbd046AFb491EB8692abD6cF7ECCC6dEE5` (named by a participant as `QDayFaucet`, `claim(address)`; code present). The web page shows "Contract: 0x33d1…bACC" (truncated) | Q&A (secondary) + live probe; page |

**Implication for the plan:** budget is tight. Discord gives 5 tUSD8 once; the web faucet gives
1 tUSD8/day/address and needs mainnet balance. A demo that moves tUSD8 should use **small amounts
(0.01–1 tUSD8)** and recycle funds. For development, the kit's local fork (`anvil --fork-url …
--chain-id 440050`) can mint unlimited tUSD8 by impersonating the master minter. "1 tQDAY covers
hundreds of contract calls" (kit); "deploying `Checkout` costs well under 0.01 tQDAY" (kit).

## Wallet setup

- MetaMask: wiki `guide/handbook/user-guide/metamask` + `guide/start/add-network.mdx`. Chain 44005, RPC above, symbol tQDAY.
- Kit web app: wagmi 2.19.5 + RainbowKit 2.2.11 (MetaMask, Rabby, WalletConnect with `NEXT_PUBLIC_WC_PROJECT_ID`).
