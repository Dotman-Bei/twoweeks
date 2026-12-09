# aevum-starter-kit (in full)

Repo: https://github.com/qday-io/aevum-starter-kit · commit **`e87bcff10fbaffcc920df658b2fdf79b4586b277`**
(2026-11-20; GitHub `updatedAt` 2026-12-01) · MIT, "© 2026 PQA Labs". Read from a shallow clone,
2026-12-09. Quotes are verbatim.

## What's in it

> - "**Contracts (Foundry):** `Checkout.sol`, a minimal pay-per-order contract with two payment modes, plus tests that run against the real tUSD8 on a local fork."
> - "**Web app (Next.js):** a setup checker, a checkout with standard and gasless payments, on-chain receipts and an activity feed."
> - "**TypeScript examples:** sign and relay a gasless payment, read events past the 1,000-block log limit, and check a wallet's setup."
> - "**`@aevum-kit/aevum`:** chain config, ABIs and helpers shared by all of the above."
> "Fork it, rename `Checkout` into whatever you're building (an invoice, a ticket, payroll, a pledge), and keep the plumbing."

Layout: `contracts/` (Foundry: `src/Checkout.sol`, `src/mocks/MockUSD8.sol`, `test/Checkout.t.sol`,
`test/fork/AevumFork.t.sol`, `test/Signing.sol`, `script/Deploy.s.sol`) · `packages/aevum/src/`
(`chain.ts`, `contracts.ts`, `eip3009.ts`, `logs.ts`, `anvil.ts`) · `web/` (Next.js 16.4.3, React 19.2,
viem 2.57.12, wagmi 2.19.5, RainbowKit 2.2.11; pages `/` setup, `/checkout`, `/receipts/[orderId]`,
`/activity`, `/docs`; `api/relay/route.ts`) · `examples/` (`check-setup`, `pay-gasless`, `read-payments`)
· `tools/check-shanghai.mjs`. Requirements: **Node 22+, pnpm (10.8.1 pinned), Foundry**. Submodules:
forge-std, openzeppelin-contracts (`git clone --recursive`). Solc **0.8.24**, `evm_version = "shanghai"`,
optimizer 200.

## Checkout.sol: signatures (verbatim)

```solidity
contract Checkout {
    struct Payment { address payer; uint64 paidAt; uint256 amount; }
    IERC20 public immutable token;
    address public immutable merchant;
    event Paid(bytes32 indexed orderId, address indexed payer, uint256 amount);
    error AlreadyPaid(bytes32 orderId);
    error ZeroAmount();
    error ZeroAddress();
    constructor(IERC20 token_, address merchant_);
    function pay(bytes32 orderId, uint256 amount) external;                 // approve + transferFrom → merchant
    function payWithAuthorization(bytes32 orderId, address from, uint256 amount,
        uint256 validAfter, uint256 validBefore, uint8 v, bytes32 r, bytes32 s) external; // EIP-3009 receiveWithAuthorization, then transfer → merchant
    function authorizationNonce(bytes32 orderId) public view returns (bytes32); // keccak256(abi.encode(address(this), orderId))
    function paymentOf(bytes32 orderId) external view returns (Payment memory);
    function isPaid(bytes32 orderId) external view returns (bool);
}
```

**Known limits the kit itself flags** ("worth fixing in yours"):
> - "**Anyone can pay any order, with any amount.** `pay(orderId, 1)` marks an order as paid for 0.000001 tUSD8, and can front-run the real buyer … Never ship on `isPaid` alone: compare the amount (and the payer, if it matters). For production, key payments by `keccak256(payer, orderId)` or have the merchant sign each quote."
> - "Use unguessable order ids (the app uses random 32 bytes). Sequential invoice numbers can be claimed in advance."
> - "The merchant is fixed at deploy time, and tokens sent straight to the contract are stuck."
> - "The contract doesn't know prices. Your app decides what an order costs (`priceOf` in `web/src/lib/order.ts`) and checks `paymentOf(orderId)` **and its amount** before delivering."

## packages/aevum: exports

- `aevumTestnet` (viem `defineChain`, id 44005, RPC `https://rpc-test.qday.info`, explorer, multicall3),
  `localAnvil` (31337), `aevumFork` (**440050** on `http://127.0.0.1:8555`), `AEVUM_FORK_CHAIN_ID`,
  `MAX_LOG_RANGE = 1000n`, `links` (`explorer`, `faucetWeb: https://faucet.qday.info/en`, `docs`), `txUrl(hash)`, `addressUrl(addr)`.
- `TUSD8_ADDRESS = 0x456569838f1d43009A91ebA4263147Afd7233483`, `TUSD8_DECIMALS = 6`,
  `tusd8Domain(chainId, verifyingContract)` → `{ name: "tUSD8", version: "2", … }`, `erc20Abi`, `eip3009Abi`, `checkoutAbi`.
- `receiveWithAuthorizationTypes`, `checkoutTypedData(chainId, token, message)`, `authorizationWindow(seconds = 600)` (validAfter = 0).
- `getLogsChunked(client, { address, event, args, fromBlock, toBlock?, step ≤ 1000, onProgress? })`: sequential chunks.
- `isAnvilAccount(addr)` (from `anvil.ts`).

## Gasless flow (EIP-3009 + relayer)

```
buyer  ── signs ReceiveWithAuthorization(from, to=Checkout, value, validAfter, validBefore, nonce) ── off-chain
relayer ── payWithAuthorization(orderId, from, amount, …, v, r, s) ──▶ Checkout
           Checkout ── receiveWithAuthorization ──▶ tUSD8 ──▶ Checkout ──▶ merchant
```
`examples/src/pay-gasless.ts` (about 40 lines): read `authorizationNonce(orderId)` → `authorizationWindow(600)` →
`buyer.signTypedData(checkoutTypedData(...))` → `parseSignature` → `simulateContract` →
`writeContract({ ...call, type: "legacy" })` → `waitForTransactionReceipt` → `txUrl(hash)`.

**Relayer** `web/src/app/api/relay/route.ts` (Next.js route, `runtime = "nodejs"`):
- `GET /api/relay?chainId=` → `{ enabled, relayer }`. `POST` body `{ chainId, orderId, from, amount, validAfter, validBefore, signature }` → `{ hash }`.
- Rails, in order: only your Checkout and only `payWithAuthorization`; amount must equal `priceOf(orderId)`;
  window ≤ **3600 s**; not already paid and not in flight (120 s); `simulateContract` first; rate limits
  **10/min per IP**, **3/min per payer**, `RELAYER_DAILY_TX_LIMIT` default **500/day**; refuses anvil's
  public keys on real networks; legacy tx; viem `nonceManager`.
- "**The limits live in memory.**" On Vercel each instance has its own copy. Move them to Redis or Upstash for real traffic.
- Env: `RELAYER_PRIVATE_KEY` (fresh test wallet, a little tQDAY), `TRUSTED_IP_HEADER` (`x-vercel-forwarded-for` on Vercel).

## Web env vars (`web/.env.example`, names only)

`NEXT_PUBLIC_NETWORKS` (`aevum` | `fork` | `local`, comma list; keep it `aevum` online) ·
`NEXT_PUBLIC_CHECKOUT_{AEVUM,FORK,LOCAL}` · `NEXT_PUBLIC_DEPLOY_BLOCK_{AEVUM,FORK}` ·
`NEXT_PUBLIC_WC_PROJECT_ID` · `NEXT_PUBLIC_REPO_URL` · server-only `RELAYER_PRIVATE_KEY`,
`RELAYER_DAILY_TX_LIMIT`, `TRUSTED_IP_HEADER`. Examples: `RPC_URL`, `CHECKOUT_ADDRESS`, `BUYER_KEY`,
`RELAYER_KEY`, `ADDRESS`.

Vercel: Root Directory `web`, keep the whole repo connected (pnpm workspace + root `pnpm-lock.yaml`).
The README has a one-click Vercel button.

## "Things that differ from Ethereum" (verbatim table, condensed)

| | What happens | What to do |
|---|---|---|
| **Shanghai EVM** | "Cancun opcodes (`MCOPY`, `TSTORE`/`TLOAD`, blob ops) don't exist. Code compiled for Cancun deploys fine, then reverts with `invalid opcode`." | "Keep `evm_version = "shanghai"` … Don't use OpenZeppelin's `*Transient` contracts." |
| **anvil hides it** | "A plain `anvil --fork-url` runs Cancun, so bad bytecode passes local tests." | "Always add `--hardfork shanghai`" |
| **1,000-block log limit** | "`eth_getLogs` over more than 1,000 blocks fails." | "Use `getLogsChunked` … Store your deploy block" |
| **No WebSocket RPC** | "`watchContractEvent` over WS won't connect." | "Poll over HTTPS" |
| **Explorer verification** | "Not working yet." | link the exact commit |
| **Legacy transactions** | "The kit's scripts and relayer send legacy (type 0) transactions, the same as QDay's own faucet." | "`--legacy` in `forge script`, `type: "legacy"` in viem." |

## FAQ (verbatim, the load-bearing ones)

- "**Do I have to use `Checkout`?** No. It's an example. Keep the parts you need (`packages/aevum`, the chunked log reader, the setup checker) and replace the rest."
- "**Can I use account abstraction?** It isn't required for this challenge, and there's no officially supported bundler or paymaster. A normal wallet plus tUSD8 payments is enough. To spare users gas, use the gasless checkout in this kit (EIP-3009 with a relayer). For budgets, limits, expiry and revoke, write them into your own contract. You can deploy your own ERC-4337 setup if you want to, but the team won't support or debug it."
- "**Can I use Hardhat?** Yes. Set `evmVersion: "shanghai"` … and `hardfork: "shanghai"` for the Hardhat network."
- "**Where do I ask for help?** In the QDay Discord's Builder Challenge channels (verify first to see them), Monday to Friday, 10:00 to 18:00 HKT."
- `pnpm audit` high advisories in `zod` / `decode-uri-component` come through WalletConnect, browser-only. The kit deliberately does not override them.

## Submitting + licensing (kit)

See `event.md` §Submission format. Licensing: "Put a permissive open-source license on your repo" ·
"keep its `LICENSE` file … and say so in your README, for example: 'Based on Aevum Starter Kit (MIT, PQA Labs)'"
· keep headers of copied files · list third-party deps and licenses (see the kit's `NOTICE.md`).

## Make-free commands (this machine has no `make`: tollgate C3)

Run from **Git Bash** (Foundry lives in `~/.foundry/bin`). Equivalents of each Makefile target:

| make target | Run instead |
|---|---|
| install | `git submodule update --init --recursive && pnpm install` |
| build | `cd contracts && forge build && cd .. && node tools/check-shanghai.mjs contracts/out` |
| test | `cd contracts && forge test --no-match-path 'test/fork/*' -vv` |
| test-fork | `cd contracts && forge test --match-path 'test/fork/*' --fork-url https://rpc-test.qday.info -vv` |
| check | build + test + test-fork, then `pnpm -r typecheck` |
| anvil | `anvil --hardfork shanghai` |
| fork | `anvil --fork-url https://rpc-test.qday.info --hardfork shanghai --chain-id 440050 --port 8555` |
| deploy-local | `cd contracts && forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |
| deploy-aevum | `cd contracts && forge script script/Deploy.s.sol --rpc-url https://rpc-test.qday.info --broadcast --legacy --account <keystore>` (keystore via `cast wallet import <name> --interactive`; optional env `MERCHANT`) |
| deal (fork only) | `cast rpc anvil_setBalance <TO> 0x8ac7230489e80000`; impersonate master minter `0x4d4b7031D35B74215bebe33F6AF6e682Ea99d0b1`; `cast send <tUSD8> "configureMinter(address,uint256)" <MM> 1000000000000000 --from <MM> --unlocked`; `cast send <tUSD8> "mint(address,uint256)" <TO> $(cast parse-units 100 6) --from <MM> --unlocked` (all `--rpc-url http://127.0.0.1:8555`) |
| deploy-fork | random deployer: `anvil_setBalance` + `anvil_impersonateAccount`, then `forge script … --rpc-url http://127.0.0.1:8555 --broadcast --unlocked --sender $DEPLOYER` (uses `openssl rand -hex 20`; available in Git Bash) |
| dev | `pnpm dev` (http://localhost:3000) |

`Deploy.s.sol`: uses real tUSD8 if code exists at its address. Otherwise it deploys `MockUSD8` **only on
31337**. `MERCHANT` env defaults to the deployer and refuses anvil public accounts outside local chains.
