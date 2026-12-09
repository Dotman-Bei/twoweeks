# Contracts Implementation Plan

**Goal:** Scaffold the TwoWeeks monorepo from the Aevum starter kit and build the two security-critical contracts (`TwoWeeks.sol`, `HiringPolicy.sol`) with unit, fuzz and invariant tests.
**Architecture:** A pnpm monorepo forked from qday-io/aevum-starter-kit @ e87bcff. `contracts/` is a Foundry project whose Solidity dependencies (OpenZeppelin 5.1.0, forge-std at the kit's pinned commit) install through pnpm, with no git submodules. `TwoWeeks.sol` holds every stream, its escrow, notice and the single-LP advance pool in one token ledger. `HiringPolicy.sol` is the AI agent's employer contract: it bounds the agent, logs refusals and freezes the agent after N strikes.
**Tech Stack:** Solidity 0.8.24 (`evm_version = "shanghai"`, optimizer 200), Foundry 1.x (forge/cast/anvil, run from Git Bash), `@openzeppelin/contracts` 5.1.0, `forge-std` github:foundry-rs/forge-std#3b20d60d14b343ee4f908cb8079495c07f5e8981, pnpm 10 (`packageManager: pnpm@10.8.1`), Node 22+.
**Source spec:** docs/superpowers/specs/2026-12-09-twoweeks-design.md

**Rules for every task in this plan (from the spec):**
- Run every command from **Git Bash**, in the repo root unless the command `cd`s.
- There is no `make`.
- Every `.sol` file starts with `// SPDX-License-Identifier: MIT` and `pragma solidity 0.8.24;`. The one exception is `MockUSD8.sol`, copied verbatim from the kit, which keeps its `^0.8.24`.
- Never use OpenZeppelin `*Transient` contracts.
- `node tools/check-shanghai.mjs contracts/out` must stay green.
- Amounts are tUSD8 base units (6 decimals). `rate` is units per second.

---

### Task 1: Scaffold the monorepo from the starter kit

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `pnpm-lock.yaml`
- Create: `.gitignore`
- Create: `LICENSE`
- Create: `NOTICE.md`
- Create: `tools/check-shanghai.mjs`
- Create: `deployments/.gitkeep`
- Create: `contracts/package.json`
- Create: `contracts/foundry.toml`
- Create: `contracts/src/mocks/MockUSD8.sol`
- Create: `contracts/src/interfaces/IERC3009.sol`
- Create: `contracts/test/Signing.sol`
- Test: `contracts/test/Smoke.t.sol`
- Create: `packages/aevum/package.json`
- Create: `packages/aevum/src/index.ts`
- Create: `packages/aevum/src/chain.ts`
- Create: `packages/aevum/src/contracts.ts`
- Create: `packages/aevum/src/eip3009.ts`
- Create: `packages/aevum/src/logs.ts`
- Create: `packages/aevum/src/anvil.ts`

**Effort:** low
**Provides:** `repo scaffold (pnpm workspace, contracts Foundry project, packages/aevum)`, `MockUSD8`, `IERC3009`, `Signing`

- [ ] **Step 1: Fetch the kit at the pinned commit into a temp folder (outside the repo, read-only use)**
      Run:
      ```bash
      KIT="$(mktemp -d)/aevum-starter-kit"
      git clone --quiet https://github.com/qday-io/aevum-starter-kit.git "$KIT"
      git -C "$KIT" checkout --quiet e87bcff10fbaffcc920df658b2fdf79b4586b277
      echo "$KIT"
      ```
      Expected: a path is printed. Keep it as `$KIT` for Step 2. Nothing is written inside the repo.

- [ ] **Step 2: Copy the kit files that stay verbatim**
      Run (repo root):
      ```bash
      mkdir -p tools deployments contracts/src/mocks contracts/src/interfaces contracts/test packages/aevum/src
      cp "$KIT/tools/check-shanghai.mjs" tools/check-shanghai.mjs
      cp "$KIT/contracts/src/mocks/MockUSD8.sol" contracts/src/mocks/MockUSD8.sol
      cp "$KIT/contracts/test/Signing.sol" contracts/test/Signing.sol
      cp "$KIT/packages/aevum/package.json" packages/aevum/package.json
      for f in index chain eip3009 logs anvil; do cp "$KIT/packages/aevum/src/$f.ts" "packages/aevum/src/$f.ts"; done
      touch deployments/.gitkeep
      ```
      Expected: no output. Do **not** copy the kit's `Checkout.sol`, `Makefile`, `.github/`, `web/`, `examples/` or `.gitmodules`.

- [ ] **Step 3: Write `packages/aevum/src/contracts.ts` (the kit file minus the Checkout ABI)**
      ```ts
      import { parseAbi, type Address } from "viem";

      /** tUSD8 on Aevum testnet: a USDC-style token (FiatTokenV2) with 6 decimals, EIP-2612 and EIP-3009. */
      export const TUSD8_ADDRESS: Address = "0x456569838f1d43009A91ebA4263147Afd7233483";
      export const TUSD8_DECIMALS = 6;

      /** EIP-712 domain of tUSD8. MockUSD8 (local) uses the same name and version. */
      export function tusd8Domain(chainId: number, verifyingContract: Address) {
        return { name: "tUSD8", version: "2", chainId, verifyingContract } as const;
      }

      export const erc20Abi = parseAbi([
        "function name() view returns (string)",
        "function symbol() view returns (string)",
        "function decimals() view returns (uint8)",
        "function balanceOf(address) view returns (uint256)",
        "function allowance(address owner, address spender) view returns (uint256)",
        "function approve(address spender, uint256 amount) returns (bool)",
        "function transfer(address to, uint256 amount) returns (bool)",
        "event Transfer(address indexed from, address indexed to, uint256 value)",
      ]);

      export const eip3009Abi = parseAbi([
        "function authorizationState(address authorizer, bytes32 nonce) view returns (bool)",
        "function transferWithAuthorization(address from, address to, uint256 value, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)",
        "function receiveWithAuthorization(address from, address to, uint256 value, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)",
        "function DOMAIN_SEPARATOR() view returns (bytes32)",
      ]);
      ```

- [ ] **Step 4: Write the root workspace files**
      `package.json`:
      ```json
      {
        "name": "twoweeks",
        "version": "0.1.0",
        "private": true,
        "description": "Per-second tUSD8 salary streams on QDay Aevum where firing only starts an escrowed notice period.",
        "license": "MIT",
        "packageManager": "pnpm@10.8.1",
        "engines": {
          "node": ">=22"
        },
        "scripts": {
          "typecheck": "pnpm -r typecheck",
          "check:shanghai": "node tools/check-shanghai.mjs contracts/out"
        },
        "pnpm": {
          "overrides": {
            "@base-org/account": "2.2.0",
            "ws@>=8.0.0 <8.21.0": "^8.21.0"
          },
          "onlyBuiltDependencies": [
            "esbuild"
          ]
        }
      }
      ```
      `pnpm-workspace.yaml`:
      ```yaml
      packages:
        - packages/*
        - contracts
      ```
      `.gitignore`:
      ```gitignore
      node_modules/
      .next/
      out/
      *.tsbuildinfo
      next-env.d.ts

      # secrets: every .env file, except examples
      .env*
      !.env.example
      !**/.env.example

      # foundry
      contracts/out/
      contracts/cache/
      contracts/broadcast/

      # local deployments and runs (only the Aevum 44005 files are committed)
      deployments/31337*.json
      deployments/440050*.json

      # design-taste-frontend working folders (never the skill itself)
      .taste-skill/
      web/.taste-skill/
      web/shots/
      shots/

      .DS_Store
      ```

- [ ] **Step 5: Write `LICENSE` and `NOTICE.md`**
      `LICENSE`:
      ```text
      MIT License

      Copyright (c) 2026 PQA Labs (Aevum Starter Kit, https://github.com/qday-io/aevum-starter-kit)
      Copyright (c) 2026 Dotman-Bei (TwoWeeks)

      Permission is hereby granted, free of charge, to any person obtaining a copy
      of this software and associated documentation files (the "Software"), to deal
      in the Software without restriction, including without limitation the rights
      to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
      copies of the Software, and to permit persons to whom the Software is
      furnished to do so, subject to the following conditions:

      The above copyright notice and this permission notice shall be included in all
      copies or substantial portions of the Software.

      THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
      IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
      FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
      AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
      LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
      OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
      SOFTWARE.
      ```
      `NOTICE.md`:
      ```markdown
      # Third-party notices

      TwoWeeks is MIT licensed (see [LICENSE](LICENSE)).

      ## Based on Aevum Starter Kit (MIT, PQA Labs)

      This repository is forked from [qday-io/aevum-starter-kit](https://github.com/qday-io/aevum-starter-kit)
      at commit `e87bcff10fbaffcc920df658b2fdf79b4586b277` (MIT, © 2026 PQA Labs). Kept from the kit:
      `packages/aevum` (chain config, ABIs, EIP-3009 helpers, chunked log reader), `tools/check-shanghai.mjs`,
      `contracts/src/mocks/MockUSD8.sol`, `contracts/test/Signing.sol`, and the web app's wallet and network plumbing.

      ## Solidity libraries (installed by pnpm into `contracts/node_modules`, not copied)

      | Project | Version | License | Source |
      |---|---|---|---|
      | forge-std | commit 3b20d60d14b343ee4f908cb8079495c07f5e8981 | MIT or Apache-2.0 | https://github.com/foundry-rs/forge-std |
      | OpenZeppelin Contracts | 5.1.0 | MIT | https://github.com/OpenZeppelin/openzeppelin-contracts |

      JavaScript dependencies carry their own licenses; run `pnpm licenses list` in the repo root to list them.
      ```

- [ ] **Step 6: Write the Foundry project files**
      `contracts/package.json`:
      ```json
      {
        "name": "contracts",
        "version": "0.1.0",
        "private": true,
        "license": "MIT",
        "devDependencies": {
          "@openzeppelin/contracts": "5.1.0",
          "forge-std": "github:foundry-rs/forge-std#3b20d60d14b343ee4f908cb8079495c07f5e8981"
        }
      }
      ```
      `contracts/foundry.toml`:
      ```toml
      [profile.default]
      src = "src"
      out = "out"
      test = "test"
      script = "script"
      libs = ["node_modules"]
      # Aevum runs the Shanghai EVM: no MCOPY, TSTORE/TLOAD or blob opcodes. Never raise this.
      solc_version = "0.8.24"
      evm_version = "shanghai"
      optimizer = true
      optimizer_runs = 200
      remappings = [
        "@openzeppelin/contracts/=node_modules/@openzeppelin/contracts/",
        "forge-std/=node_modules/forge-std/src/",
      ]
            # pnpm links packages into the repo-root node_modules/.pnpm store; let solc read them there.
      allow_paths = ["../node_modules"]
      fs_permissions = [{ access = "read-write", path = "../deployments" }]

      [fuzz]
      runs = 256

      [invariant]
      runs = 64
      depth = 64
      fail_on_revert = true

      [rpc_endpoints]
      aevum = "https://rpc-test.qday.info"
      fork = "http://127.0.0.1:8555"

      [fmt]
      line_length = 110
      ```
      `contracts/src/interfaces/IERC3009.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      /// @notice EIP-3009 (USDC-style) signed transfers. tUSD8 on Aevum implements this.
      interface IERC3009 {
          function receiveWithAuthorization(
              address from,
              address to,
              uint256 value,
              uint256 validAfter,
              uint256 validBefore,
              bytes32 nonce,
              uint8 v,
              bytes32 r,
              bytes32 s
          ) external;

          function authorizationState(address authorizer, bytes32 nonce) external view returns (bool);
      }
      ```

- [ ] **Step 7: Write the smoke test**
      `contracts/test/Smoke.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {MockUSD8} from "../src/mocks/MockUSD8.sol";

      contract SmokeTest is Test {
          function test_mockUsd8_matchesTusd8Shape() public {
              MockUSD8 t = new MockUSD8();
              t.mint(address(this), 1_000_000);
              assertEq(t.decimals(), 6);
              assertEq(t.name(), "tUSD8");
              assertEq(t.balanceOf(address(this)), 1_000_000);
          }
      }
      ```

- [ ] **Step 8: Install dependencies (creates `pnpm-lock.yaml`)**
      Run: `pnpm install`
      Expected: ends with `Done in …`; `contracts/node_modules/forge-std/src/Test.sol` and `contracts/node_modules/@openzeppelin/contracts/utils/ReentrancyGuard.sol` exist.

- [ ] **Step 9: Build, test and Shanghai-check (THE GATE)**
      Run: `cd contracts && forge build && forge test --match-path test/Smoke.t.sol && node ../tools/check-shanghai.mjs out`
      Expected: PASS. `forge test` reports `1 passed; 0 failed`, and the last line is `✓ <n> bytecode blobs checked: Shanghai-safe.`

- [ ] **Step 10: Commit (kernel-performed — no agent runs this)**
      Message: `chore: scaffold TwoWeeks monorepo from aevum-starter-kit e87bcff`

---

### Task 2: `TwoWeeks.sol`: streams, escrowed notice, withdraw, advance pool

**Files:**
- Create: `contracts/src/TwoWeeks.sol`
- Test: `contracts/test/TwoWeeks.t.sol`

**Depends on:** Task 1
**Effort:** xhigh
**Model tier:** top
**Provides:** `TwoWeeks contract`
**Requires:** `repo scaffold (pnpm workspace, contracts Foundry project, packages/aevum)`, `MockUSD8`

Context you need: `MockUSD8` (from Task 1, `contracts/src/mocks/MockUSD8.sol`) is an ERC-20 named "tUSD8" with 6 decimals, a public `mint(address to, uint256 amount)`, EIP-712 domain ("tUSD8", "2"), `DOMAIN_SEPARATOR()`, and EIP-3009 `receiveWithAuthorization(...)`. The whole contract below is written in this task. Task 3 then tests its advance/pool path in depth.

The time rules (spec §3.1) every function relies on, with `now = block.timestamp`:
- `depletion = start + deposit / rate`
- `end = stopAt == 0 ? depletion : min(stopAt, depletion)`
- `accrued = rate × (min(now, end) − start)`, `pending = accrued − collected`
- `guaranteedEnd = stopAt != 0 ? end : min(depletion, now + notice)`
- `guaranteedPay = rate × max(0, guaranteedEnd − now)`

- [ ] **Step 1: Write the failing stream tests**
      `contracts/test/TwoWeeks.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../src/TwoWeeks.sol";

      contract TwoWeeksTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          address internal employer = makeAddr("employer");
          address internal worker = makeAddr("worker");
          address internal lp = makeAddr("lp");
          address internal stranger = makeAddr("stranger");

          uint256 internal constant RATE = 1000; // 0.001 tUSD8 per second
          uint64 internal constant NOTICE = 300; // 5 minutes
          uint256 internal constant DEPOSIT = 600_000; // 0.6 tUSD8 = 600 s of pay
          uint256 internal t0;

          function setUp() public {
              vm.warp(1_700_000_000);
              t0 = block.timestamp;
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), lp, 100);
              token.mint(employer, 10_000_000);
              vm.prank(employer);
              token.approve(address(tw), type(uint256).max);
          }

          function _open() internal returns (uint256 id) {
              vm.prank(employer);
              id = tw.createStream(worker, RATE, NOTICE, DEPOSIT);
          }

          function test_constructor_rejectsBadConfig() public {
              vm.expectRevert(TwoWeeks.ZeroAddress.selector);
              new TwoWeeks(IERC20(address(0)), lp, 100);
              vm.expectRevert(TwoWeeks.ZeroAddress.selector);
              new TwoWeeks(IERC20(address(token)), address(0), 100);
              vm.expectRevert(TwoWeeks.FeeTooHigh.selector);
              new TwoWeeks(IERC20(address(token)), lp, 1001);
          }

          function test_createStream_recordsAndPullsEscrow() public {
              vm.expectEmit(true, true, true, true);
              emit TwoWeeks.StreamCreated(1, employer, worker, RATE, NOTICE, DEPOSIT);
              uint256 id = _open();
              assertEq(id, 1);
              assertEq(tw.nextStreamId(), 2);
              TwoWeeks.Stream memory s = tw.getStream(id);
              assertEq(s.employer, employer);
              assertEq(s.worker, worker);
              assertEq(s.rate, RATE);
              assertEq(s.deposit, DEPOSIT);
              assertEq(s.collected, 0);
              assertEq(s.owed, 0);
              assertEq(s.start, t0);
              assertEq(s.notice, NOTICE);
              assertEq(s.stopAt, 0);
              assertEq(token.balanceOf(address(tw)), DEPOSIT);
              assertEq(tw.endTime(id), t0 + 600);
          }

          function test_createStream_revertsWhenNoticeIsNotFunded() public {
              vm.prank(employer);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.Underfunded.selector, 300_000));
              tw.createStream(worker, RATE, NOTICE, 299_999);
          }

          function test_createStream_revertsOnInvalidTerms() public {
              vm.startPrank(employer);
              vm.expectRevert(TwoWeeks.ZeroAddress.selector);
              tw.createStream(address(0), RATE, NOTICE, DEPOSIT);
              vm.expectRevert(TwoWeeks.InvalidTerms.selector);
              tw.createStream(worker, 0, NOTICE, DEPOSIT);
              vm.expectRevert(TwoWeeks.InvalidTerms.selector);
              tw.createStream(worker, RATE, 0, DEPOSIT);
              vm.expectRevert(TwoWeeks.InvalidTerms.selector);
              tw.createStream(worker, RATE, uint64(365 days) + 1, type(uint256).max);
              vm.expectRevert(TwoWeeks.InvalidTerms.selector);
              tw.createStream(employer, RATE, NOTICE, DEPOSIT);
              vm.stopPrank();
          }

          function test_accruesPerSecond_andAnyoneCanTriggerWithdrawToWorker() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              assertEq(tw.accrued(id), 10_000);
              assertEq(tw.pending(id), 10_000);
              (uint256 toWorker, uint256 toPool) = tw.withdrawable(id);
              assertEq(toWorker, 10_000);
              assertEq(toPool, 0);
              vm.prank(stranger);
              (toWorker, toPool) = tw.withdraw(id);
              assertEq(toWorker, 10_000);
              assertEq(toPool, 0);
              assertEq(token.balanceOf(worker), 10_000);
              assertEq(token.balanceOf(stranger), 0);
              assertEq(tw.pending(id), 0);
          }

          function test_withdraw_isNoopWhenNothingPending() public {
              uint256 id = _open();
              (uint256 toWorker, uint256 toPool) = tw.withdraw(id);
              assertEq(toWorker, 0);
              assertEq(toPool, 0);
          }

          function test_streamStopsAtDepletion() public {
              uint256 id = _open();
              vm.warp(t0 + 1000);
              assertEq(tw.accrued(id), DEPOSIT);
              assertEq(tw.guaranteedPay(id), 0);
              tw.withdraw(id);
              assertEq(token.balanceOf(worker), DEPOSIT);
              assertEq(token.balanceOf(address(tw)), 0);
          }

          function test_giveNotice_refundsExcess_andPaysNoticeExactly() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              vm.expectEmit(true, false, false, true);
              emit TwoWeeks.NoticeGiven(id, uint64(t0 + 310), 290_000);
              vm.prank(employer);
              uint256 refund = tw.giveNotice(id);
              assertEq(refund, 290_000);
              assertEq(token.balanceOf(employer), 10_000_000 - DEPOSIT + 290_000);
              assertEq(tw.endTime(id), t0 + 310);
              assertEq(tw.guaranteedEnd(id), t0 + 310);
              assertEq(tw.guaranteedPay(id), 300_000);
              assertEq(tw.reclaimable(id), 0);
              vm.warp(t0 + 1000);
              tw.withdraw(id);
              assertEq(token.balanceOf(worker), 310_000);
              assertEq(token.balanceOf(address(tw)), 0);
              // exact to the unit: worker + employer refund == deposit
              assertEq(token.balanceOf(worker) + 290_000, DEPOSIT);
          }

          function test_giveNotice_guards() public {
              uint256 id = _open();
              vm.prank(stranger);
              vm.expectRevert(TwoWeeks.NotEmployer.selector);
              tw.giveNotice(id);
              vm.prank(employer);
              tw.giveNotice(id);
              vm.prank(employer);
              vm.expectRevert(TwoWeeks.NoticeAlreadyGiven.selector);
              tw.giveNotice(id);
          }

          function test_giveNotice_afterDepletionReverts() public {
              uint256 id = _open();
              vm.warp(t0 + 600);
              vm.prank(employer);
              vm.expectRevert(TwoWeeks.StreamEnded.selector);
              tw.giveNotice(id);
          }

          function test_reclaim_cannotTouchTheNoticeReserve() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              assertEq(tw.reclaimable(id), 290_000);
              vm.prank(employer);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.BelowGuarantee.selector, 290_000));
              tw.reclaim(id, 290_001);
              vm.prank(employer);
              tw.reclaim(id, 290_000);
              assertEq(tw.getStream(id).deposit, 310_000);
              assertEq(tw.guaranteedEnd(id), t0 + 310);
              assertEq(tw.guaranteedPay(id), 300_000);
              assertEq(tw.reclaimable(id), 0);
          }

          function test_reclaim_onExactlyFundedStream_revertsBelowGuaranteeZero() public {
              vm.prank(employer);
              uint256 id = tw.createStream(worker, 500, NOTICE, 150_000);
              vm.warp(t0 + 5);
              vm.prank(employer);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.BelowGuarantee.selector, 0));
              tw.reclaim(id, 150_000);
          }

          function test_reclaim_guards() public {
              uint256 id = _open();
              vm.prank(stranger);
              vm.expectRevert(TwoWeeks.NotEmployer.selector);
              tw.reclaim(id, 1);
              vm.prank(employer);
              vm.expectRevert(TwoWeeks.ZeroAmount.selector);
              tw.reclaim(id, 0);
          }

          function test_reclaim_dustAfterDepletion() public {
              vm.prank(employer);
              uint256 id = tw.createStream(worker, RATE, NOTICE, 600_500);
              vm.warp(t0 + 700);
              assertEq(tw.reclaimable(id), 500);
              vm.prank(employer);
              tw.reclaim(id, 500);
              tw.withdraw(id);
              assertEq(token.balanceOf(worker), 600_000);
              assertEq(token.balanceOf(address(tw)), 0);
          }

          function test_topUp_extendsRunway_andIsBlockedAfterNotice() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              vm.prank(employer);
              tw.topUp(id, 100_000);
              assertEq(tw.endTime(id), t0 + 700);
              vm.prank(stranger);
              vm.expectRevert(TwoWeeks.NotEmployer.selector);
              tw.topUp(id, 1);
              vm.prank(employer);
              tw.giveNotice(id);
              vm.prank(employer);
              vm.expectRevert(TwoWeeks.NoticeAlreadyGiven.selector);
              tw.topUp(id, 1);
          }

          function test_topUp_afterDepletionReverts() public {
              uint256 id = _open();
              vm.warp(t0 + 600);
              vm.prank(employer);
              vm.expectRevert(TwoWeeks.StreamEnded.selector);
              tw.topUp(id, 1);
          }

          function test_guaranteedPay_whileEscrowRunsDown() public {
              uint256 id = _open();
              assertEq(tw.guaranteedPay(id), 300_000);
              vm.warp(t0 + 400);
              assertEq(tw.guaranteedEnd(id), t0 + 600);
              assertEq(tw.guaranteedPay(id), 200_000);
          }

          function test_unknownStreamReverts() public {
              vm.expectRevert(TwoWeeks.UnknownStream.selector);
              tw.getStream(7);
              vm.expectRevert(TwoWeeks.UnknownStream.selector);
              tw.withdraw(7);
          }
      }
      ```

- [ ] **Step 2: Run to confirm it fails**
      Run: `cd contracts && forge test --match-path test/TwoWeeks.t.sol`
      Expected: FAIL, a compiler error that `../src/TwoWeeks.sol` is not found.

- [ ] **Step 3: Implement `contracts/src/TwoWeeks.sol`**
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
      import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
      import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
      import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

      /// @title TwoWeeks
      /// @notice Per-second tUSD8 salary streams where firing only starts an escrowed notice period, plus a
      ///         single-LP pool that advances guaranteed-but-unaccrued pay with no credit risk.
      /// @dev Amounts are token base units; `rate` is units per second. All math is integer and exact.
      ///      There is no admin, no pause, and no way to change a stream's rate, notice or worker.
      contract TwoWeeks is ReentrancyGuard, EIP712 {
          using SafeERC20 for IERC20;

          struct Stream {
              address employer;
              address worker;
              uint256 rate;
              uint256 deposit;
              uint256 collected;
              uint256 owed;
              uint64 start;
              uint64 notice;
              uint64 stopAt;
          }

          uint16 public constant MAX_FEE_BPS = 1000;
          uint64 public constant MAX_NOTICE = 365 days;
          bytes32 public constant ADVANCE_TYPEHASH =
              keccak256("Advance(uint256 streamId,uint256 amount,uint256 nonce,uint256 deadline)");

          IERC20 public immutable token;
          address public immutable lp;
          uint16 public immutable feeBps;

          uint256 public nextStreamId = 1;
          uint256 public poolLiquidity;
          mapping(address worker => uint256) public nonces;
          mapping(uint256 id => Stream) private _streams;

          event StreamCreated(
              uint256 indexed id, address indexed employer, address indexed worker, uint256 rate, uint64 notice, uint256 deposit
          );
          event ToppedUp(uint256 indexed id, uint256 amount);
          event NoticeGiven(uint256 indexed id, uint64 endsAt, uint256 refund);
          event Reclaimed(uint256 indexed id, uint256 amount);
          event Withdrawn(uint256 indexed id, address indexed worker, uint256 toWorker, uint256 toPool);
          event Advanced(uint256 indexed id, address indexed worker, uint256 amount, uint256 fee, uint256 net);
          event LiquidityDeposited(address indexed lp, uint256 amount);
          event LiquidityWithdrawn(address indexed lp, uint256 amount);

          error ZeroAddress();
          error ZeroAmount();
          error InvalidTerms();
          error Underfunded(uint256 required);
          error FeeTooHigh();
          error UnknownStream();
          error NotEmployer();
          error NotWorker();
          error NotLp();
          error NoticeAlreadyGiven();
          error StreamEnded();
          error BelowGuarantee(uint256 reclaimable);
          error AdvanceTooLarge(uint256 capacity);
          error InsufficientLiquidity(uint256 available);
          error SignatureExpired();
          error InvalidSignature();

          constructor(IERC20 token_, address lp_, uint16 feeBps_) EIP712("TwoWeeks", "1") {
              if (address(token_) == address(0) || lp_ == address(0)) revert ZeroAddress();
              if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
              token = token_;
              lp = lp_;
              feeBps = feeBps_;
          }

          // ------------------------------------------------------------------ employer

          /// @notice Open a stream to `worker`. The escrow must cover at least one full notice window.
          function createStream(address worker, uint256 rate, uint64 notice, uint256 deposit)
              external
              nonReentrant
              returns (uint256 id)
          {
              if (worker == address(0)) revert ZeroAddress();
              if (rate == 0 || notice == 0 || notice > MAX_NOTICE || worker == msg.sender) revert InvalidTerms();
              uint256 required = rate * notice;
              if (deposit < required) revert Underfunded(required);
              id = nextStreamId++;
              _streams[id] = Stream({
                  employer: msg.sender,
                  worker: worker,
                  rate: rate,
                  deposit: deposit,
                  collected: 0,
                  owed: 0,
                  start: uint64(block.timestamp),
                  notice: notice,
                  stopAt: 0
              });
              emit StreamCreated(id, msg.sender, worker, rate, notice, deposit);
              token.safeTransferFrom(msg.sender, address(this), deposit);
          }

          /// @notice Add escrow to a running stream (before notice, before it runs dry).
          function topUp(uint256 id, uint256 amount) external nonReentrant {
              Stream storage st = _get(id);
              if (msg.sender != st.employer) revert NotEmployer();
              if (amount == 0) revert ZeroAmount();
              if (st.stopAt != 0) revert NoticeAlreadyGiven();
              if (block.timestamp >= _depletion(st)) revert StreamEnded();
              st.deposit += amount;
              emit ToppedUp(id, amount);
              token.safeTransferFrom(msg.sender, address(this), amount);
          }

          /// @notice Fire the worker: the stream now ends `notice` seconds from now (or earlier if the escrow
          ///         runs out first). Everything above the final pay is refunded to the employer at once.
          function giveNotice(uint256 id) external nonReentrant returns (uint256 refund) {
              Stream storage st = _get(id);
              if (msg.sender != st.employer) revert NotEmployer();
              if (st.stopAt != 0) revert NoticeAlreadyGiven();
              if (block.timestamp >= _depletion(st)) revert StreamEnded();
              st.stopAt = uint64(block.timestamp) + st.notice;
              uint256 e = _end(st);
              refund = st.deposit - st.rate * (e - st.start);
              st.deposit -= refund;
              emit NoticeGiven(id, uint64(e), refund);
              if (refund > 0) token.safeTransfer(st.employer, refund);
          }

          /// @notice Take back escrow that is not needed to keep the notice guarantee.
          function reclaim(uint256 id, uint256 amount) external nonReentrant {
              Stream storage st = _get(id);
              if (msg.sender != st.employer) revert NotEmployer();
              if (amount == 0) revert ZeroAmount();
              uint256 r = _reclaimable(st);
              if (amount > r) revert BelowGuarantee(r);
              st.deposit -= amount;
              emit Reclaimed(id, amount);
              token.safeTransfer(st.employer, amount);
          }

          // ------------------------------------------------------------------ worker

          /// @notice Pay out everything accrued: the pool's advance lien first, the worker after.
          ///         Anyone may call it; the money only ever goes to the worker (and the pool).
          function withdraw(uint256 id) external nonReentrant returns (uint256 toWorker, uint256 toPool) {
              return _withdraw(id, _get(id));
          }

          /// @notice Draw `amount` of guaranteed-but-unaccrued pay now, less the fee. The stream repays the pool.
          function advance(uint256 id, uint256 amount) external nonReentrant returns (uint256 net) {
              Stream storage st = _get(id);
              if (msg.sender != st.worker) revert NotWorker();
              net = _advance(id, st, amount);
          }

          /// @notice `advance` with the worker's EIP-712 signature, so a relayer can pay the gas.
          ///         The net amount always goes to the stream's worker: there is no recipient parameter.
          function advanceWithSig(uint256 id, uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s)
              external
              nonReentrant
              returns (uint256 net)
          {
              Stream storage st = _get(id);
              if (block.timestamp > deadline) revert SignatureExpired();
              bytes32 digest =
                  _hashTypedDataV4(keccak256(abi.encode(ADVANCE_TYPEHASH, id, amount, nonces[st.worker], deadline)));
              (address signer, ECDSA.RecoverError err,) = ECDSA.tryRecover(digest, v, r, s);
              if (err != ECDSA.RecoverError.NoError || signer != st.worker) revert InvalidSignature();
              nonces[st.worker] += 1;
              net = _advance(id, st, amount);
          }

          // ------------------------------------------------------------------ pool

          function depositLiquidity(uint256 amount) external nonReentrant {
              if (msg.sender != lp) revert NotLp();
              if (amount == 0) revert ZeroAmount();
              poolLiquidity += amount;
              emit LiquidityDeposited(msg.sender, amount);
              token.safeTransferFrom(msg.sender, address(this), amount);
          }

          function withdrawLiquidity(uint256 amount) external nonReentrant {
              if (msg.sender != lp) revert NotLp();
              if (amount == 0) revert ZeroAmount();
              if (amount > poolLiquidity) revert InsufficientLiquidity(poolLiquidity);
              poolLiquidity -= amount;
              emit LiquidityWithdrawn(msg.sender, amount);
              token.safeTransfer(msg.sender, amount);
          }

          // ------------------------------------------------------------------ views

          function getStream(uint256 id) external view returns (Stream memory) {
              return _get(id);
          }

          function endTime(uint256 id) external view returns (uint256) {
              return _end(_get(id));
          }

          function accrued(uint256 id) external view returns (uint256) {
              return _accrued(_get(id));
          }

          function pending(uint256 id) external view returns (uint256) {
              Stream storage st = _get(id);
              return _accrued(st) - st.collected;
          }

          function withdrawable(uint256 id) external view returns (uint256 toWorker, uint256 toPool) {
              Stream storage st = _get(id);
              uint256 p = _accrued(st) - st.collected;
              toPool = p < st.owed ? p : st.owed;
              toWorker = p - toPool;
          }

          function guaranteedEnd(uint256 id) external view returns (uint256) {
              return _guaranteedEnd(_get(id));
          }

          function guaranteedPay(uint256 id) external view returns (uint256) {
              return _guaranteedPay(_get(id));
          }

          /// @notice The most a worker can advance right now (what `advance` will accept after it collects).
          function advanceCapacity(uint256 id) external view returns (uint256) {
              Stream storage st = _get(id);
              uint256 p = _accrued(st) - st.collected;
              uint256 g = _guaranteedPay(st);
              if (st.owed > p) {
                  uint256 shortfall = st.owed - p;
                  return g > shortfall ? g - shortfall : 0;
              }
              return g;
          }

          function reclaimable(uint256 id) external view returns (uint256) {
              return _reclaimable(_get(id));
          }

          /// @notice Fee on an advance of `amount`, rounded up in the pool's favour.
          function advanceFee(uint256 amount) public view returns (uint256) {
              return (amount * feeBps + 9_999) / 10_000;
          }

          // solhint-disable-next-line func-name-mixedcase
          function DOMAIN_SEPARATOR() external view returns (bytes32) {
              return _domainSeparatorV4();
          }

          // ------------------------------------------------------------------ internals

          function _get(uint256 id) private view returns (Stream storage st) {
              st = _streams[id];
              if (st.employer == address(0)) revert UnknownStream();
          }

          function _depletion(Stream storage st) private view returns (uint256) {
              return uint256(st.start) + st.deposit / st.rate;
          }

          function _end(Stream storage st) private view returns (uint256) {
              uint256 d = _depletion(st);
              if (st.stopAt != 0 && st.stopAt < d) return st.stopAt;
              return d;
          }

          function _accrued(Stream storage st) private view returns (uint256) {
              uint256 e = _end(st);
              uint256 t = block.timestamp < e ? block.timestamp : e;
              return st.rate * (t - st.start);
          }

          function _guaranteedEnd(Stream storage st) private view returns (uint256) {
              if (st.stopAt != 0) return _end(st);
              uint256 d = _depletion(st);
              uint256 w = block.timestamp + st.notice;
              return d < w ? d : w;
          }

          function _guaranteedPay(Stream storage st) private view returns (uint256) {
              uint256 g = _guaranteedEnd(st);
              return g > block.timestamp ? st.rate * (g - block.timestamp) : 0;
          }

          function _reclaimable(Stream storage st) private view returns (uint256) {
              if (st.stopAt == 0 && block.timestamp < _depletion(st)) {
                  uint256 unaccrued = st.deposit - st.rate * (block.timestamp - st.start);
                  uint256 reserve = st.rate * st.notice;
                  return unaccrued > reserve ? unaccrued - reserve : 0;
              }
              return st.deposit - st.rate * (_end(st) - st.start);
          }

          function _withdraw(uint256 id, Stream storage st) private returns (uint256 toWorker, uint256 toPool) {
              uint256 p = _accrued(st) - st.collected;
              if (p == 0) return (0, 0);
              toPool = p < st.owed ? p : st.owed;
              toWorker = p - toPool;
              st.collected += p;
              st.owed -= toPool;
              poolLiquidity += toPool;
              emit Withdrawn(id, st.worker, toWorker, toPool);
              if (toWorker > 0) token.safeTransfer(st.worker, toWorker);
          }

          function _advance(uint256 id, Stream storage st, uint256 amount) private returns (uint256 net) {
              if (amount == 0) revert ZeroAmount();
              _withdraw(id, st);
              uint256 g = _guaranteedPay(st);
              if (st.owed + amount > g) revert AdvanceTooLarge(g > st.owed ? g - st.owed : 0);
              uint256 fee = advanceFee(amount);
              net = amount - fee;
              if (net == 0) revert ZeroAmount();
              if (net > poolLiquidity) revert InsufficientLiquidity(poolLiquidity);
              poolLiquidity -= net;
              st.owed += amount;
              emit Advanced(id, st.worker, amount, fee, net);
              token.safeTransfer(st.worker, net);
          }
      }
      ```

- [ ] **Step 4: Run to confirm it passes (THE GATE)**
      Run: `cd contracts && forge build && forge test --match-path test/TwoWeeks.t.sol && node ../tools/check-shanghai.mjs out`
      Expected: PASS. `forge test` reports `18 passed; 0 failed`, and the last line is `✓ <n> bytecode blobs checked: Shanghai-safe.`

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**
      Message: `feat(contracts): TwoWeeks notice-escrow salary streams`

---

### Task 3: Advance pool: liquidity, advances, pool-first repayment, signed advance

**Files:**
- Modify: `contracts/src/TwoWeeks.sol` (only if a test below exposes a bug; the spec §3.1 rules win)
- Test: `contracts/test/TwoWeeksAdvance.t.sol`

**Depends on:** Task 2
**Effort:** xhigh
**Model tier:** top
**Provides:** `TwoWeeks advance path verified`
**Requires:** `TwoWeeks contract`, `MockUSD8`

The `TwoWeeks` interface you test (from Task 2, `contracts/src/TwoWeeks.sol`):
```solidity
constructor(IERC20 token_, address lp_, uint16 feeBps_);
function createStream(address worker, uint256 rate, uint64 notice, uint256 deposit) external returns (uint256 id);
function giveNotice(uint256 id) external returns (uint256 refund);
function withdraw(uint256 id) external returns (uint256 toWorker, uint256 toPool);
function advance(uint256 id, uint256 amount) external returns (uint256 net);
function advanceWithSig(uint256 id, uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s) external returns (uint256 net);
function depositLiquidity(uint256 amount) external;   // lp only
function withdrawLiquidity(uint256 amount) external;  // lp only
function getStream(uint256 id) external view returns (TwoWeeks.Stream memory); // employer, worker, rate, deposit, collected, owed, start, notice, stopAt
function advanceCapacity(uint256 id) external view returns (uint256);
function advanceFee(uint256 amount) public view returns (uint256); // ceil(amount * feeBps / 10000)
function poolLiquidity() external view returns (uint256);
function nonces(address worker) external view returns (uint256);
function ADVANCE_TYPEHASH() external view returns (bytes32); // keccak256("Advance(uint256 streamId,uint256 amount,uint256 nonce,uint256 deadline)")
function DOMAIN_SEPARATOR() external view returns (bytes32);  // EIP-712 ("TwoWeeks", "1")
error AdvanceTooLarge(uint256 capacity); error InsufficientLiquidity(uint256 available); error NotWorker(); error NotLp(); error ZeroAmount();
event Advanced(uint256 indexed id, address indexed worker, uint256 amount, uint256 fee, uint256 net);
```

- [ ] **Step 1: Write the advance tests**
      `contracts/test/TwoWeeksAdvance.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../src/TwoWeeks.sol";

      contract TwoWeeksAdvanceTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          address internal employer = makeAddr("employer");
          address internal worker;
          uint256 internal workerPk;
          address internal lp = makeAddr("lp");
          address internal stranger = makeAddr("stranger");
          uint256 internal t0;

          function setUp() public {
              (worker, workerPk) = makeAddrAndKey("worker");
              vm.warp(1_700_000_000);
              t0 = block.timestamp;
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), lp, 100);
              token.mint(employer, 10_000_000);
              token.mint(lp, 1_000_000);
              vm.prank(employer);
              token.approve(address(tw), type(uint256).max);
              vm.startPrank(lp);
              token.approve(address(tw), type(uint256).max);
              tw.depositLiquidity(500_000);
              vm.stopPrank();
          }

          function _open() internal returns (uint256 id) {
              vm.prank(employer);
              id = tw.createStream(worker, 1000, 300, 600_000);
          }

          function test_advanceAfterNotice_isRepaidPoolFirst_toTheUnit() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              vm.prank(employer);
              tw.giveNotice(id); // ends at t0+310, refund 290_000
              assertEq(tw.advanceCapacity(id), 300_000);
              vm.expectEmit(true, true, false, true);
              emit TwoWeeks.Advanced(id, worker, 250_000, 2_500, 247_500);
              vm.prank(worker);
              uint256 net = tw.advance(id, 250_000);
              assertEq(net, 247_500);
              assertEq(token.balanceOf(worker), 10_000 + 247_500); // accrued pay collected first, then the advance
              assertEq(tw.getStream(id).owed, 250_000);
              assertEq(tw.poolLiquidity(), 500_000 - 247_500);

              vm.warp(t0 + 110);
              (uint256 toWorker, uint256 toPool) = tw.withdraw(id);
              assertEq(toWorker, 0);
              assertEq(toPool, 100_000);
              assertEq(tw.getStream(id).owed, 150_000);

              vm.warp(t0 + 1000);
              (toWorker, toPool) = tw.withdraw(id);
              assertEq(toPool, 150_000);
              assertEq(toWorker, 50_000);
              assertEq(tw.getStream(id).owed, 0);
              assertEq(token.balanceOf(worker), 310_000 - 2_500); // total pay minus the fee
              assertEq(tw.poolLiquidity(), 500_000 + 2_500); // LP principal back plus the fee

              vm.prank(lp);
              tw.withdrawLiquidity(502_500);
              assertEq(token.balanceOf(lp), 1_002_500);
              assertEq(token.balanceOf(address(tw)), 0);
          }

          function test_advanceBeforeNotice_thenFiredSameSecond_poolStillWhole() public {
              uint256 id = _open();
              vm.warp(t0 + 5);
              assertEq(tw.advanceCapacity(id), 300_000);
              vm.prank(worker);
              assertEq(tw.advance(id, 300_000), 297_000);
              vm.prank(employer);
              uint256 refund = tw.giveNotice(id); // ends at t0+305
              assertEq(refund, 600_000 - 305_000);
              vm.warp(t0 + 1000);
              (uint256 toWorker, uint256 toPool) = tw.withdraw(id);
              assertEq(toPool, 300_000);
              assertEq(toWorker, 0);
              assertEq(tw.getStream(id).owed, 0);
              assertEq(tw.poolLiquidity(), 500_000 - 297_000 + 300_000);
          }

          function test_advance_rejectsMoreThanGuaranteed() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              vm.prank(employer);
              tw.giveNotice(id);
              vm.prank(worker);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.AdvanceTooLarge.selector, 300_000));
              tw.advance(id, 300_001);
          }

          function test_advance_secondAdvanceSeesOutstandingLien() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              vm.prank(employer);
              tw.giveNotice(id);
              vm.prank(worker);
              tw.advance(id, 200_000);
              assertEq(tw.advanceCapacity(id), 100_000);
              vm.prank(worker);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.AdvanceTooLarge.selector, 100_000));
              tw.advance(id, 100_001);
              vm.prank(worker);
              tw.advance(id, 100_000);
              assertEq(tw.advanceCapacity(id), 0);
          }

          function test_advance_onlyWorker() public {
              uint256 id = _open();
              vm.prank(stranger);
              vm.expectRevert(TwoWeeks.NotWorker.selector);
              tw.advance(id, 1000);
          }

          function test_advance_needsLiquidity() public {
              uint256 id = _open();
              vm.prank(lp);
              tw.withdrawLiquidity(500_000);
              vm.prank(worker);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.InsufficientLiquidity.selector, 0));
              tw.advance(id, 100_000);
          }

          function test_advanceFee_roundsUp_andTinyAdvanceReverts() public {
              assertEq(tw.advanceFee(1), 1);
              assertEq(tw.advanceFee(100), 1);
              assertEq(tw.advanceFee(150), 2);
              assertEq(tw.advanceFee(250_000), 2_500);
              uint256 id = _open();
              vm.prank(worker);
              vm.expectRevert(TwoWeeks.ZeroAmount.selector);
              tw.advance(id, 1);
              vm.prank(worker);
              vm.expectRevert(TwoWeeks.ZeroAmount.selector);
              tw.advance(id, 0);
          }

          function test_liquidity_onlyLp_andBounded() public {
              vm.prank(stranger);
              vm.expectRevert(TwoWeeks.NotLp.selector);
              tw.depositLiquidity(1);
              vm.prank(stranger);
              vm.expectRevert(TwoWeeks.NotLp.selector);
              tw.withdrawLiquidity(1);
              vm.prank(lp);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.InsufficientLiquidity.selector, 500_000));
              tw.withdrawLiquidity(500_001);
          }

          function test_advanceWithSig_relayerPaysGas_workerGetsFunds() public {
              uint256 id = _open();
              vm.warp(t0 + 10);
              uint256 deadline = block.timestamp + 600;
              bytes32 structHash = keccak256(abi.encode(tw.ADVANCE_TYPEHASH(), id, uint256(100_000), uint256(0), deadline));
              bytes32 digest = keccak256(abi.encodePacked("\x19\x01", tw.DOMAIN_SEPARATOR(), structHash));
              (uint8 v, bytes32 r, bytes32 s) = vm.sign(workerPk, digest);
              address relayer = makeAddr("relayer");
              vm.prank(relayer);
              uint256 net = tw.advanceWithSig(id, 100_000, deadline, v, r, s);
              assertEq(net, 99_000);
              assertEq(token.balanceOf(relayer), 0);
              assertEq(token.balanceOf(worker), 10_000 + 99_000);
              assertEq(tw.nonces(worker), 1);
          }
      }
      ```

- [ ] **Step 2: Run the new tests**
      Run: `cd contracts && forge test --match-path test/TwoWeeksAdvance.t.sol -vv`
      Expected: all 9 tests pass against the Task 2 contract. If one fails, read the failing assertion against spec §3.1 first: the spec wins. Fix `contracts/src/TwoWeeks.sol` only when the contract disagrees with the spec, never by weakening a test.

- [ ] **Step 3: Run the whole contract suite with Shanghai check (THE GATE)**
      Run: `cd contracts && forge build && forge test --match-path "test/TwoWeeks*.t.sol" && node ../tools/check-shanghai.mjs out`
      Expected: PASS. `27 passed; 0 failed` across 2 suites (18 + 9); the last line is `✓ <n> bytecode blobs checked: Shanghai-safe.`

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      Message: `test(contracts): advance pool, pool-first repayment and signed advance`

---

### Task 5: `HiringPolicy.sol`: the AI hiring agent's bounded employer contract

**Files:**
- Create: `contracts/src/HiringPolicy.sol`
- Test: `contracts/test/HiringPolicy.t.sol`

**Depends on:** Task 3
**Effort:** high
**Model tier:** top
**Provides:** `HiringPolicy contract`
**Requires:** `TwoWeeks contract`, `IERC3009`, `Signing`, `MockUSD8`

Upstream interfaces you use:
- `TwoWeeks` (`contracts/src/TwoWeeks.sol`, Task 2):
  ```solidity
  function token() external view returns (IERC20);
  function createStream(address worker, uint256 rate, uint64 notice, uint256 deposit) external returns (uint256 id);
  function giveNotice(uint256 id) external returns (uint256 refund);   // employer only
  function reclaim(uint256 id, uint256 amount) external;               // employer only; BelowGuarantee(uint256)
  function getStream(uint256 id) external view returns (TwoWeeks.Stream memory); // .stopAt, .deposit, .employer
  function endTime(uint256 id) external view returns (uint256);
  error NotEmployer();
  ```
- `IERC3009` (`contracts/src/interfaces/IERC3009.sol`, Task 1): `receiveWithAuthorization(address from, address to, uint256 value, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)`.
- `Signing` (`contracts/test/Signing.sol`, Task 1): `struct Auth { address from; address to; uint256 value; uint256 validAfter; uint256 validBefore; bytes32 nonce; }` and `Signing.signReceive(Vm vm, uint256 pk, bytes32 domainSeparator, Auth memory a) returns (uint8 v, bytes32 r, bytes32 s)`.
- `MockUSD8.DOMAIN_SEPARATOR()`, `mint(address,uint256)`; a replayed authorization reverts `AuthorizationUsedAlready()`.

Budget rule (spec D6): `committed` = Σ current `TwoWeeks.deposit` of streams this policy hired. Hire needs `deposit ≤ budget − committed`. A notice refund lowers it; an owner reclaim lowers it; paid wages stay counted.

- [ ] **Step 1: Write the failing policy tests**
      `contracts/test/HiringPolicy.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../src/TwoWeeks.sol";
      import {HiringPolicy} from "../src/HiringPolicy.sol";
      import {Signing} from "./Signing.sol";

      contract HiringPolicyTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          HiringPolicy internal policy;
          address internal owner;
          uint256 internal ownerPk;
          address internal agent = makeAddr("agent");
          address internal lp = makeAddr("lp");
          address internal ada = makeAddr("ada");
          address internal ben = makeAddr("ben");
          address internal stranger = makeAddr("stranger");
          address internal constant BAD = 0x000000000000000000000000000000000000BAd0; // EIP-55 checksum of …bad0
          uint256 internal t0;

          uint8 internal constant HIRE = uint8(HiringPolicy.Action.Hire);

          function setUp() public {
              (owner, ownerPk) = makeAddrAndKey("owner");
              vm.warp(1_700_000_000);
              t0 = block.timestamp;
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), lp, 100);
              policy = new HiringPolicy(tw, owner, agent, 1_200_000, 2_000, 300, uint64(t0 + 14 days), 3);
              token.mint(owner, 5_000_000);
          }

          function _fund(uint256 amount, bytes32 fundingId) internal {
              Signing.Auth memory a = Signing.Auth({
                  from: owner,
                  to: address(policy),
                  value: amount,
                  validAfter: 0,
                  validBefore: block.timestamp + 600,
                  nonce: policy.fundingNonce(fundingId)
              });
              (uint8 v, bytes32 r, bytes32 s) = Signing.signReceive(vm, ownerPk, token.DOMAIN_SEPARATOR(), a);
              policy.fundWithAuthorization(fundingId, amount, 0, block.timestamp + 600, v, r, s);
          }

          function _hire(address worker, uint256 deposit) internal returns (uint256 id) {
              vm.prank(agent);
              id = policy.hire(worker, 1000, 300, deposit);
          }

          function test_constructor_validates() public {
              vm.expectRevert(HiringPolicy.ZeroAddress.selector);
              new HiringPolicy(tw, address(0), agent, 1, 1, 1, uint64(t0 + 1), 3);
              vm.expectRevert(HiringPolicy.InvalidConfig.selector);
              new HiringPolicy(tw, owner, owner, 1, 1, 1, uint64(t0 + 1), 3);
              vm.expectRevert(HiringPolicy.InvalidConfig.selector);
              new HiringPolicy(tw, owner, agent, 1, 1, 1, uint64(t0), 3);
              vm.expectRevert(HiringPolicy.InvalidConfig.selector);
              new HiringPolicy(tw, owner, agent, 1, 1, 1, uint64(t0 + 1), 0);
              vm.expectRevert(HiringPolicy.InvalidConfig.selector);
              new HiringPolicy(tw, owner, agent, 1, uint256(type(uint128).max) + 1, 1, uint64(t0 + 1), 3);
          }

          function test_fundWithAuthorization_oneSignature_anyoneSubmits_noReplay() public {
              _fund(1_200_000, keccak256("payroll-1"));
              assertEq(token.balanceOf(address(policy)), 1_200_000);
              Signing.Auth memory a = Signing.Auth({
                  from: owner,
                  to: address(policy),
                  value: 1,
                  validAfter: 0,
                  validBefore: block.timestamp + 600,
                  nonce: policy.fundingNonce(keccak256("payroll-1"))
              });
              (uint8 v, bytes32 r, bytes32 s) = Signing.signReceive(vm, ownerPk, token.DOMAIN_SEPARATOR(), a);
              vm.expectRevert(MockUSD8.AuthorizationUsedAlready.selector);
              policy.fundWithAuthorization(keccak256("payroll-1"), 1, 0, block.timestamp + 600, v, r, s);
          }

          function test_hire_opensStreamWithPolicyAsEmployer() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              assertEq(id, 1);
              assertEq(policy.committed(), 600_000);
              assertTrue(policy.isHired(id));
              assertEq(policy.hiredCount(), 1);
              assertEq(tw.getStream(id).employer, address(policy));
              assertEq(tw.getStream(id).worker, ada);
              assertEq(policy.budgetRemaining(), 600_000);
          }

          function test_hire_byStrangerReverts() public {
              vm.prank(stranger);
              vm.expectRevert(HiringPolicy.NotAuthorized.selector);
              policy.hire(ada, 1000, 300, 600_000);
          }

          function _expectRefusal(uint8 action, HiringPolicy.Reason reason, address target, uint256 value) internal {
              vm.expectEmit(true, true, false, true);
              emit HiringPolicy.Refused(agent, action, uint8(reason), target, value);
          }

          function test_hire_refusals_areLoggedNotReverted() public {
              _fund(1_200_000, keccak256("f"));
              _expectRefusal(HIRE, HiringPolicy.Reason.RateAboveCap, BAD, 1_000_000);
              vm.prank(agent);
              assertEq(policy.hire(BAD, 1_000_000, 300, 1_000_000), 0);
              assertEq(policy.refusals(), 1);
              assertEq(policy.committed(), 0);

              _expectRefusal(HIRE, HiringPolicy.Reason.NoticeBelowMin, BAD, 10_000);
              vm.prank(agent);
              assertEq(policy.hire(BAD, 1000, 10, 10_000), 0);
              assertEq(policy.refusals(), 2);
          }

          function test_hire_eachReason() public {
              _fund(1_000_000, keccak256("f"));
              vm.prank(owner);
              policy.setRefusalThreshold(100);
              vm.startPrank(agent);
              _expectRefusal(HIRE, HiringPolicy.Reason.InvalidWorker, owner, 600_000);
              policy.hire(owner, 1000, 300, 600_000);
              _expectRefusal(HIRE, HiringPolicy.Reason.InvalidWorker, address(0), 600_000);
              policy.hire(address(0), 1000, 300, 600_000);
              _expectRefusal(HIRE, HiringPolicy.Reason.InvalidTerms, ada, 600_000);
              policy.hire(ada, 0, 300, 600_000);
              _expectRefusal(HIRE, HiringPolicy.Reason.InvalidTerms, ada, 600_000);
              policy.hire(ada, 1000, uint64(365 days) + 1, 600_000);
              _expectRefusal(HIRE, HiringPolicy.Reason.InvalidTerms, ada, 299_999);
              policy.hire(ada, 1000, 300, 299_999);
              _expectRefusal(HIRE, HiringPolicy.Reason.OverBudget, ada, 1_200_001);
              policy.hire(ada, 1000, 300, 1_200_001);
              _expectRefusal(HIRE, HiringPolicy.Reason.InsufficientFunds, ada, 1_100_000);
              policy.hire(ada, 1000, 300, 1_100_000);
              _expectRefusal(HIRE, HiringPolicy.Reason.OverBudget, ada, type(uint256).max);
              policy.hire(ada, 1000, 300, type(uint256).max);
              vm.stopPrank();
              assertEq(policy.committed(), 0);
              assertEq(policy.hiredCount(), 0);
          }

          function test_threeStrikes_freezeNewHiresOnly() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              vm.startPrank(agent);
              policy.sweep(BAD, 1);
              policy.hire(BAD, 1_000_000, 300, 1_000_000);
              vm.expectEmit(true, false, false, true);
              emit HiringPolicy.AgentFrozen(agent, 3);
              policy.hire(BAD, 1000, 10, 10_000);
              assertTrue(policy.frozen());
              // frozen: a new hire is refused
              _expectRefusal(HIRE, HiringPolicy.Reason.Frozen, ben, 600_000);
              assertEq(policy.hire(ben, 1000, 300, 600_000), 0);
              // frozen: giving notice is still allowed (the worst the agent can do), existing pay untouched
              assertTrue(policy.giveNotice(id));
              vm.stopPrank();
              assertTrue(tw.getStream(id).stopAt != 0);
              // only the owner can un-freeze
              vm.prank(agent);
              assertFalse(policy.unfreeze());
              assertTrue(policy.frozen());
              vm.prank(owner);
              assertTrue(policy.unfreeze());
              assertFalse(policy.frozen());
              assertEq(policy.refusals(), 0);
          }

          function test_revoke_endsAllAgentPowers_existingStreamsKeepPaying() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              vm.prank(owner);
              policy.revoke();
              vm.startPrank(agent);
              _expectRefusal(HIRE, HiringPolicy.Reason.Revoked, ben, 600_000);
              assertEq(policy.hire(ben, 1000, 300, 600_000), 0);
              assertFalse(policy.giveNotice(id));
              vm.stopPrank();
              assertEq(tw.getStream(id).stopAt, 0);
              vm.warp(t0 + 100);
              tw.withdraw(id);
              assertEq(token.balanceOf(ada), 100_000);
              // the owner keeps every power
              vm.prank(owner);
              assertTrue(policy.giveNotice(id));
          }

          function test_expiry_refusesHireAndNotice() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              vm.warp(t0 + 14 days);
              vm.startPrank(agent);
              _expectRefusal(HIRE, HiringPolicy.Reason.Expired, ben, 600_000);
              policy.hire(ben, 1000, 300, 600_000);
              assertFalse(policy.giveNotice(id));
              vm.stopPrank();
          }

          function test_giveNotice_refundLowersCommitted() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              vm.warp(t0 + 10);
              vm.prank(agent);
              assertTrue(policy.giveNotice(id));
              assertEq(policy.committed(), 310_000);
              assertEq(token.balanceOf(address(policy)), 1_200_000 - 600_000 + 290_000);
              // a second notice on the same stream is refused for the agent (InvalidStream)
              vm.prank(agent);
              assertFalse(policy.giveNotice(id));
              // an id this policy never hired is refused too
              vm.prank(agent);
              assertFalse(policy.giveNotice(999));
          }

          function test_hireFireRehire_cannotExceedTheCap() public {
              _fund(5_000_000, keccak256("f"));
              vm.prank(owner);
              policy.setRefusalThreshold(100);
              uint256 hires;
              for (uint256 i = 0; i < 10; i++) {
                  uint256 room = policy.budgetRemaining();
                  uint256 deposit = room < 600_000 ? room : 600_000;
                  vm.prank(agent);
                  uint256 id = policy.hire(ada, 1000, 300, deposit);
                  if (id == 0) continue;
                  hires += 1;
                  vm.prank(agent);
                  policy.giveNotice(id); // fired in the same second: final pay 300_000 stays locked
              }
              assertEq(hires, 4);
              assertEq(policy.committed(), 1_200_000);
              uint256 sum;
              uint256[] memory ids = policy.hiredStreams();
              for (uint256 i = 0; i < ids.length; i++) {
                  sum += tw.getStream(ids[i]).deposit;
              }
              assertEq(sum, policy.committed());
              assertLe(policy.committed(), policy.budget());
          }

          function test_ownerOnly_functions_refuseAgent_revertStranger() public {
              _fund(1_200_000, keccak256("f"));
              vm.prank(owner);
              policy.setRefusalThreshold(100);
              vm.startPrank(agent);
              assertFalse(policy.sweep(BAD, 1));
              assertFalse(policy.reclaim(1, 1));
              assertFalse(policy.setRefusalThreshold(50));
              assertFalse(policy.revoke());
              vm.stopPrank();
              assertEq(policy.refusalThreshold(), 100);
              assertFalse(policy.revoked());
              vm.startPrank(stranger);
              vm.expectRevert(HiringPolicy.NotAuthorized.selector);
              policy.sweep(stranger, 1);
              vm.expectRevert(HiringPolicy.NotAuthorized.selector);
              policy.unfreeze();
              vm.expectRevert(HiringPolicy.NotAuthorized.selector);
              policy.giveNotice(1);
              vm.stopPrank();
              vm.prank(owner);
              assertTrue(policy.sweep(owner, 200_000));
              assertEq(token.balanceOf(address(policy)), 1_000_000);
              vm.prank(owner);
              vm.expectRevert(HiringPolicy.InvalidThreshold.selector);
              policy.setRefusalThreshold(0);
          }

          function test_ownerReclaim_lowersCommitted_andNeverBreaksTheGuarantee() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              vm.warp(t0 + 10);
              vm.prank(owner);
              assertTrue(policy.reclaim(id, 290_000));
              assertEq(policy.committed(), 310_000);
              vm.prank(owner);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.BelowGuarantee.selector, 0));
              policy.reclaim(id, 1);
              vm.prank(owner);
              vm.expectRevert(HiringPolicy.UnknownStream.selector);
              policy.reclaim(999, 1);
          }

          function test_agentCallingTheStreamContractDirectly_isNotTheEmployer() public {
              _fund(1_200_000, keccak256("f"));
              uint256 id = _hire(ada, 600_000);
              vm.prank(agent);
              vm.expectRevert(TwoWeeks.NotEmployer.selector);
              tw.reclaim(id, 600_000);
          }
      }
      ```

- [ ] **Step 2: Run to confirm it fails**
      Run: `cd contracts && forge test --match-path test/HiringPolicy.t.sol`
      Expected: FAIL, a compiler error that `../src/HiringPolicy.sol` is not found.

- [ ] **Step 3: Implement `contracts/src/HiringPolicy.sol`**
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
      import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
      import {TwoWeeks} from "./TwoWeeks.sol";
      import {IERC3009} from "./interfaces/IERC3009.sol";

      /// @title HiringPolicy
      /// @notice The AI hiring agent's employer contract. The owner funds it with one EIP-3009 signature and
      ///         bounds the agent (budget, rate cap, minimum notice, expiry, revoke). An out-of-bounds request
      ///         from the agent changes nothing: it emits `Refused` and adds a strike; at the threshold the
      ///         agent is frozen (no new hires). TwoWeeks' rules bind this contract like any employer, so no
      ///         freeze, revoke or owner action can touch an existing stream's escrow.
      contract HiringPolicy is ReentrancyGuard {
          using SafeERC20 for IERC20;

          enum Action {
              Hire,
              GiveNotice,
              Sweep,
              Reclaim,
              Unfreeze,
              SetThreshold,
              Revoke
          }

          enum Reason {
              Revoked,
              Frozen,
              Expired,
              InvalidWorker,
              InvalidTerms,
              RateAboveCap,
              NoticeBelowMin,
              OverBudget,
              InsufficientFunds,
              InvalidStream,
              NotPermitted
          }

          uint64 public constant MAX_NOTICE = 365 days;

          TwoWeeks public immutable twoWeeks;
          IERC20 public immutable token;
          address public immutable owner;
          address public immutable agent;
          uint256 public immutable budget;
          uint256 public immutable maxRate;
          uint64 public immutable minNotice;
          uint64 public immutable expiry;

          uint8 public refusalThreshold;
          uint256 public committed;
          uint256 public refusals;
          bool public frozen;
          bool public revoked;
          mapping(uint256 streamId => bool) public isHired;
          uint256[] private _hired;

          event Funded(bytes32 indexed fundingId, uint256 amount);
          event Hired(uint256 indexed streamId, address indexed worker, uint256 rate, uint64 notice, uint256 deposit);
          event NoticeRequested(uint256 indexed streamId, address indexed by, uint256 refund);
          event Refused(address indexed agent, uint8 indexed action, uint8 reason, address target, uint256 value);
          event AgentFrozen(address indexed agent, uint256 refusals);
          event AgentUnfrozen(address indexed agent);
          event AgentRevoked(address indexed agent);
          event RefusalThresholdSet(uint8 threshold);
          event Swept(address indexed to, uint256 amount);
          event EscrowReclaimed(uint256 indexed streamId, uint256 amount);

          error NotAuthorized();
          error ZeroAddress();
          error ZeroAmount();
          error InvalidConfig();
          error InvalidThreshold();
          error UnknownStream();

          constructor(
              TwoWeeks twoWeeks_,
              address owner_,
              address agent_,
              uint256 budget_,
              uint256 maxRate_,
              uint64 minNotice_,
              uint64 expiry_,
              uint8 refusalThreshold_
          ) {
              if (address(twoWeeks_) == address(0) || owner_ == address(0) || agent_ == address(0)) revert ZeroAddress();
              if (
                  owner_ == agent_ || budget_ == 0 || maxRate_ == 0 || maxRate_ > type(uint128).max || minNotice_ == 0
                      || minNotice_ > MAX_NOTICE || expiry_ <= block.timestamp || refusalThreshold_ == 0
              ) revert InvalidConfig();
              twoWeeks = twoWeeks_;
              token = twoWeeks_.token();
              owner = owner_;
              agent = agent_;
              budget = budget_;
              maxRate = maxRate_;
              minNotice = minNotice_;
              expiry = expiry_;
              refusalThreshold = refusalThreshold_;
          }

          // ------------------------------------------------------------------ funding

          /// @notice Pull `amount` from the owner with one EIP-3009 ReceiveWithAuthorization. Anyone may submit.
          function fundWithAuthorization(
              bytes32 fundingId,
              uint256 amount,
              uint256 validAfter,
              uint256 validBefore,
              uint8 v,
              bytes32 r,
              bytes32 s
          ) external nonReentrant {
              if (amount == 0) revert ZeroAmount();
              IERC3009(address(token)).receiveWithAuthorization(
                  owner, address(this), amount, validAfter, validBefore, fundingNonce(fundingId), v, r, s
              );
              emit Funded(fundingId, amount);
          }

          /// @notice The EIP-3009 nonce the owner signs for `fundingId` (binds the signature to this policy).
          function fundingNonce(bytes32 fundingId) public view returns (bytes32) {
              return keccak256(abi.encode(address(this), fundingId));
          }

          // ------------------------------------------------------------------ agent

          /// @notice Hire `worker` on a notice stream. Returns 0 (and logs a refusal) when out of bounds.
          function hire(address worker, uint256 rate, uint64 notice, uint256 deposit)
              external
              nonReentrant
              returns (uint256 streamId)
          {
              if (msg.sender != agent) revert NotAuthorized();
              Reason reason;
              bool refused = true;
              if (revoked) {
                  reason = Reason.Revoked;
              } else if (frozen) {
                  reason = Reason.Frozen;
              } else if (block.timestamp >= expiry) {
                  reason = Reason.Expired;
              } else if (
                  worker == address(0) || worker == owner || worker == agent || worker == address(this)
                      || worker == address(twoWeeks)
              ) {
                  reason = Reason.InvalidWorker;
              } else if (rate == 0 || notice == 0 || notice > MAX_NOTICE) {
                  reason = Reason.InvalidTerms;
              } else if (rate > maxRate) {
                  reason = Reason.RateAboveCap;
              } else if (notice < minNotice) {
                  reason = Reason.NoticeBelowMin;
              } else if (deposit < rate * notice) {
                  reason = Reason.InvalidTerms;
              } else if (deposit > budget - committed) {
                  reason = Reason.OverBudget;
              } else if (token.balanceOf(address(this)) < deposit) {
                  reason = Reason.InsufficientFunds;
              } else {
                  refused = false;
              }
              if (refused) {
                  _refuse(Action.Hire, reason, worker, deposit);
                  return 0;
              }
              committed += deposit;
              token.forceApprove(address(twoWeeks), deposit);
              streamId = twoWeeks.createStream(worker, rate, notice, deposit);
              _hired.push(streamId);
              isHired[streamId] = true;
              emit Hired(streamId, worker, rate, notice, deposit);
          }

          /// @notice Start a hired worker's notice. The owner always may; the agent may unless revoked or
          ///         expired (a freeze does not stop it: notice is the worst the agent can do).
          function giveNotice(uint256 streamId) external nonReentrant returns (bool) {
              if (msg.sender == agent) {
                  Reason reason;
                  bool refused = true;
                  if (revoked) {
                      reason = Reason.Revoked;
                  } else if (block.timestamp >= expiry) {
                      reason = Reason.Expired;
                  } else if (!isHired[streamId] || !_active(streamId)) {
                      reason = Reason.InvalidStream;
                  } else {
                      refused = false;
                  }
                  if (refused) {
                      _refuse(Action.GiveNotice, reason, address(0), streamId);
                      return false;
                  }
              } else if (msg.sender != owner) {
                  revert NotAuthorized();
              }
              uint256 refund = twoWeeks.giveNotice(streamId);
              committed -= refund;
              emit NoticeRequested(streamId, msg.sender, refund);
              return true;
          }

          // ------------------------------------------------------------------ owner

          /// @notice Send unallocated funds (unspent budget and notice refunds) out of the policy.
          function sweep(address to, uint256 amount) external nonReentrant returns (bool) {
              if (!_ownerOrRefuse(Action.Sweep, to, amount)) return false;
              if (to == address(0)) revert ZeroAddress();
              if (amount == 0) revert ZeroAmount();
              emit Swept(to, amount);
              token.safeTransfer(to, amount);
              return true;
          }

          /// @notice Reclaim escrow above a hired stream's guarantee (TwoWeeks enforces the bound).
          function reclaim(uint256 streamId, uint256 amount) external nonReentrant returns (bool) {
              if (!_ownerOrRefuse(Action.Reclaim, address(0), streamId)) return false;
              if (!isHired[streamId]) revert UnknownStream();
              twoWeeks.reclaim(streamId, amount);
              committed -= amount;
              emit EscrowReclaimed(streamId, amount);
              return true;
          }

          function unfreeze() external nonReentrant returns (bool) {
              if (!_ownerOrRefuse(Action.Unfreeze, address(0), 0)) return false;
              frozen = false;
              refusals = 0;
              emit AgentUnfrozen(agent);
              return true;
          }

          function setRefusalThreshold(uint8 threshold) external nonReentrant returns (bool) {
              if (!_ownerOrRefuse(Action.SetThreshold, address(0), threshold)) return false;
              if (threshold == 0) revert InvalidThreshold();
              refusalThreshold = threshold;
              emit RefusalThresholdSet(threshold);
              return true;
          }

          /// @notice Permanently end every agent power. Existing streams keep paying.
          function revoke() external nonReentrant returns (bool) {
              if (!_ownerOrRefuse(Action.Revoke, address(0), 0)) return false;
              revoked = true;
              emit AgentRevoked(agent);
              return true;
          }

          // ------------------------------------------------------------------ views

          function hiredStreams() external view returns (uint256[] memory) {
              return _hired;
          }

          function hiredCount() external view returns (uint256) {
              return _hired.length;
          }

          function budgetRemaining() external view returns (uint256) {
              return budget - committed;
          }

          // ------------------------------------------------------------------ internals

          function _active(uint256 streamId) private view returns (bool) {
              TwoWeeks.Stream memory st = twoWeeks.getStream(streamId);
              return st.stopAt == 0 && block.timestamp < twoWeeks.endTime(streamId);
          }

          function _ownerOrRefuse(Action action, address target, uint256 value) private returns (bool) {
              if (msg.sender == owner) return true;
              if (msg.sender == agent) {
                  _refuse(action, Reason.NotPermitted, target, value);
                  return false;
              }
              revert NotAuthorized();
          }

          function _refuse(Action action, Reason reason, address target, uint256 value) private {
              refusals += 1;
              emit Refused(agent, uint8(action), uint8(reason), target, value);
              if (!frozen && refusals >= refusalThreshold) {
                  frozen = true;
                  emit AgentFrozen(agent, refusals);
              }
          }
      }
      ```

- [ ] **Step 4: Run to confirm it passes (THE GATE)**
      Run: `cd contracts && forge build && forge test --match-path test/HiringPolicy.t.sol && node ../tools/check-shanghai.mjs out`
      Expected: PASS. `14 passed; 0 failed`; the last line is `✓ <n> bytecode blobs checked: Shanghai-safe.`

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**
      Message: `feat(contracts): HiringPolicy with logged refusals and circuit breaker`

---

### Task 4: Fuzz + invariant suite (conservation, no credit risk, budget cap, signed-advance safety)

**Files:**
- Test: `contracts/test/invariant/TwoWeeksHandler.sol`
- Test: `contracts/test/invariant/TwoWeeksInvariant.t.sol`
- Test: `contracts/test/invariant/PolicyHandler.sol`
- Test: `contracts/test/invariant/PolicyInvariant.t.sol`
- Test: `contracts/test/AdvanceSig.t.sol`
- Test: `contracts/test/PolicyFuzz.t.sol`
- Modify: `contracts/src/TwoWeeks.sol` (only to fix a bug the suite proves against spec §3)
- Modify: `contracts/src/HiringPolicy.sol` (only to fix a bug the suite proves against spec §3.3)

**Depends on:** Task 3, Task 5
**Effort:** high
**Model tier:** top
**Provides:** `invariant suite`
**Requires:** `TwoWeeks contract`, `HiringPolicy contract`, `MockUSD8`

Upstream interfaces (Tasks 2 and 5):
```solidity
// TwoWeeks (contracts/src/TwoWeeks.sol)
struct Stream { address employer; address worker; uint256 rate; uint256 deposit; uint256 collected; uint256 owed; uint64 start; uint64 notice; uint64 stopAt; }
function createStream(address worker, uint256 rate, uint64 notice, uint256 deposit) external returns (uint256 id);
function topUp(uint256 id, uint256 amount) external;
function giveNotice(uint256 id) external returns (uint256 refund);
function reclaim(uint256 id, uint256 amount) external;                // BelowGuarantee(uint256 reclaimable)
function withdraw(uint256 id) external returns (uint256 toWorker, uint256 toPool);
function advance(uint256 id, uint256 amount) external returns (uint256 net);
function advanceWithSig(uint256 id, uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s) external returns (uint256 net);
function depositLiquidity(uint256 amount) external; function withdrawLiquidity(uint256 amount) external;
function getStream(uint256 id) external view returns (Stream memory);
function endTime(uint256 id) external view returns (uint256);
function pending(uint256 id) external view returns (uint256);
function guaranteedPay(uint256 id) external view returns (uint256);
function advanceCapacity(uint256 id) external view returns (uint256);
function reclaimable(uint256 id) external view returns (uint256);
function advanceFee(uint256 amount) external view returns (uint256);
function poolLiquidity() external view returns (uint256);
function nonces(address) external view returns (uint256);
function ADVANCE_TYPEHASH() external view returns (bytes32);
function DOMAIN_SEPARATOR() external view returns (bytes32);
error SignatureExpired(); error InvalidSignature(); error BelowGuarantee(uint256 reclaimable);
// HiringPolicy (contracts/src/HiringPolicy.sol)
constructor(TwoWeeks twoWeeks_, address owner_, address agent_, uint256 budget_, uint256 maxRate_, uint64 minNotice_, uint64 expiry_, uint8 refusalThreshold_);
function hire(address worker, uint256 rate, uint64 notice, uint256 deposit) external returns (uint256 streamId); // agent; 0 = refused
function giveNotice(uint256 streamId) external returns (bool);   // agent or owner
function sweep(address to, uint256 amount) external returns (bool);
function reclaim(uint256 streamId, uint256 amount) external returns (bool);
function unfreeze() external returns (bool); function revoke() external returns (bool); function setRefusalThreshold(uint8) external returns (bool);
function hiredStreams() external view returns (uint256[] memory);
function committed() external view returns (uint256); function budget() external view returns (uint256);
function fundingNonce(bytes32 fundingId) external view returns (bytes32);
```

- [ ] **Step 1: Write the TwoWeeks handler**
      `contracts/test/invariant/TwoWeeksHandler.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {MockUSD8} from "../../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../../src/TwoWeeks.sol";

      /// @dev Drives TwoWeeks with bounded, always-valid actions (fail_on_revert = true) and books every
      ///      token movement in ghost variables.
      contract TwoWeeksHandler is Test {
          TwoWeeks public tw;
          MockUSD8 public token;
          address public lp;
          address[] internal employers;
          address[] internal workers;
          uint256[] public ids;

          uint256 public ghostDeposits;
          uint256 public ghostToWorker;
          uint256 public ghostToPool;
          uint256 public ghostRefunds;
          uint256 public ghostLpIn;
          uint256 public ghostLpOut;
          uint256 public ghostAdvNet;
          uint256 public ghostFees;

          constructor(TwoWeeks tw_, MockUSD8 token_, address lp_) {
              tw = tw_;
              token = token_;
              lp = lp_;
              for (uint256 i = 0; i < 3; i++) {
                  address e = makeAddr(string.concat("employer", vm.toString(i)));
                  address w = makeAddr(string.concat("worker", vm.toString(i)));
                  employers.push(e);
                  workers.push(w);
                  token.mint(e, 1e15);
                  vm.prank(e);
                  token.approve(address(tw), type(uint256).max);
              }
              token.mint(lp, 1e15);
              vm.prank(lp);
              token.approve(address(tw), type(uint256).max);
          }

          function idsLength() external view returns (uint256) {
              return ids.length;
          }

          function _pick(uint256 seed) internal view returns (uint256) {
              return ids[seed % ids.length];
          }

          function _running(uint256 id) internal view returns (bool) {
              return tw.getStream(id).stopAt == 0 && block.timestamp < tw.endTime(id);
          }

          function create(uint256 e, uint256 w, uint256 rate, uint256 notice, uint256 extra) external {
              rate = bound(rate, 1, 1e6);
              notice = bound(notice, 1, 30 days);
              extra = bound(extra, 0, 1e12);
              uint256 dep = rate * notice + extra;
              vm.prank(employers[e % 3]);
              uint256 id = tw.createStream(workers[w % 3], rate, uint64(notice), dep);
              ids.push(id);
              ghostDeposits += dep;
          }

          function topUp(uint256 seed, uint256 amount) external {
              if (ids.length == 0) return;
              uint256 id = _pick(seed);
              if (!_running(id)) return;
              amount = bound(amount, 1, 1e12);
              vm.prank(tw.getStream(id).employer);
              tw.topUp(id, amount);
              ghostDeposits += amount;
          }

          function giveNotice(uint256 seed) external {
              if (ids.length == 0) return;
              uint256 id = _pick(seed);
              if (!_running(id)) return;
              vm.prank(tw.getStream(id).employer);
              ghostRefunds += tw.giveNotice(id);
          }

          function reclaim(uint256 seed, uint256 amount) external {
              if (ids.length == 0) return;
              uint256 id = _pick(seed);
              uint256 r = tw.reclaimable(id);
              if (r == 0) return;
              amount = bound(amount, 1, r);
              vm.prank(tw.getStream(id).employer);
              tw.reclaim(id, amount);
              ghostRefunds += amount;
          }

          function reclaimTooMuch(uint256 seed, uint256 extra) external {
              if (ids.length == 0) return;
              uint256 id = _pick(seed);
              uint256 r = tw.reclaimable(id);
              extra = bound(extra, 1, 1e12);
              vm.prank(tw.getStream(id).employer);
              vm.expectRevert(abi.encodeWithSelector(TwoWeeks.BelowGuarantee.selector, r));
              tw.reclaim(id, r + extra);
          }

          function withdraw(uint256 seed) external {
              if (ids.length == 0) return;
              (uint256 a, uint256 b) = tw.withdraw(_pick(seed));
              ghostToWorker += a;
              ghostToPool += b;
          }

          function advance(uint256 seed, uint256 amount) external {
              if (ids.length == 0) return;
              uint256 id = _pick(seed);
              (uint256 a, uint256 b) = tw.withdraw(id); // book the collection advance() would do first
              ghostToWorker += a;
              ghostToPool += b;
              uint256 cap = tw.advanceCapacity(id);
              if (cap == 0) return;
              amount = bound(amount, 1, cap);
              uint256 fee = tw.advanceFee(amount);
              if (amount - fee == 0 || amount - fee > tw.poolLiquidity()) return;
              vm.prank(tw.getStream(id).worker);
              ghostAdvNet += tw.advance(id, amount);
              ghostFees += fee;
          }

          function lpDeposit(uint256 amount) external {
              amount = bound(amount, 1, 1e12);
              vm.prank(lp);
              tw.depositLiquidity(amount);
              ghostLpIn += amount;
          }

          function lpWithdraw(uint256 amount) external {
              uint256 l = tw.poolLiquidity();
              if (l == 0) return;
              amount = bound(amount, 1, l);
              vm.prank(lp);
              tw.withdrawLiquidity(amount);
              ghostLpOut += amount;
          }

          function warp(uint256 secs) external {
              secs = bound(secs, 1, 2 days);
              vm.warp(block.timestamp + secs);
          }
      }
      ```

- [ ] **Step 2: Write the TwoWeeks invariants**
      `contracts/test/invariant/TwoWeeksInvariant.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../../src/TwoWeeks.sol";
      import {TwoWeeksHandler} from "./TwoWeeksHandler.sol";

      contract TwoWeeksInvariantTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          TwoWeeksHandler internal h;
          address internal lp = makeAddr("lp");

          function setUp() public {
              vm.warp(1_700_000_000);
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), lp, 100);
              h = new TwoWeeksHandler(tw, token, lp);
              targetContract(address(h));
              bytes4[] memory sel = new bytes4[](10);
              sel[0] = TwoWeeksHandler.create.selector;
              sel[1] = TwoWeeksHandler.topUp.selector;
              sel[2] = TwoWeeksHandler.giveNotice.selector;
              sel[3] = TwoWeeksHandler.reclaim.selector;
              sel[4] = TwoWeeksHandler.reclaimTooMuch.selector;
              sel[5] = TwoWeeksHandler.withdraw.selector;
              sel[6] = TwoWeeksHandler.advance.selector;
              sel[7] = TwoWeeksHandler.lpDeposit.selector;
              sel[8] = TwoWeeksHandler.lpWithdraw.selector;
              sel[9] = TwoWeeksHandler.warp.selector;
              targetSelector(FuzzSelector({addr: address(h), selectors: sel}));
          }

          function _escrowAndOwed() internal view returns (uint256 escrow, uint256 owed) {
              for (uint256 i = 0; i < h.idsLength(); i++) {
                  TwoWeeks.Stream memory s = tw.getStream(h.ids(i));
                  escrow += s.deposit - s.collected;
                  owed += s.owed;
              }
          }

          /// tUSD8 held == unpaid escrow + pool liquidity, to the unit.
          function invariant_conservation() public view {
              (uint256 escrow,) = _escrowAndOwed();
              assertEq(token.balanceOf(address(tw)), escrow + tw.poolLiquidity());
          }

          /// Everything employers put in is paid to workers, repaid to the pool, refunded, or still escrowed.
          function invariant_moneyInEqualsMoneyOut() public view {
              (uint256 escrow,) = _escrowAndOwed();
              assertEq(h.ghostDeposits(), h.ghostToWorker() + h.ghostToPool() + h.ghostRefunds() + escrow);
          }

          /// No credit risk: every advance lien is covered by pay that cannot be taken back.
          function invariant_noCreditRisk() public view {
              for (uint256 i = 0; i < h.idsLength(); i++) {
                  uint256 id = h.ids(i);
                  assertLe(tw.getStream(id).owed, tw.pending(id) + tw.guaranteedPay(id));
              }
          }

          /// The escrow always covers accrued-unpaid pay plus the guaranteed notice pay.
          function invariant_escrowCoversGuarantee() public view {
              for (uint256 i = 0; i < h.idsLength(); i++) {
                  uint256 id = h.ids(i);
                  TwoWeeks.Stream memory s = tw.getStream(id);
                  assertGe(s.deposit - s.collected, tw.pending(id) + tw.guaranteedPay(id));
              }
          }

          /// Pool books: liquidity + outstanding liens + LP withdrawals == LP principal in + fees earned.
          /// (Written without subtraction: the LP may withdraw fees on top of its principal.)
          function invariant_poolBooks() public view {
              (, uint256 owed) = _escrowAndOwed();
              assertEq(tw.poolLiquidity() + owed + h.ghostLpOut(), h.ghostLpIn() + h.ghostFees());
          }
      }
      ```

- [ ] **Step 3: Write the policy handler and invariants**
      `contracts/test/invariant/PolicyHandler.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {TwoWeeks} from "../../src/TwoWeeks.sol";
      import {HiringPolicy} from "../../src/HiringPolicy.sol";

      /// @dev Random agent and owner behaviour against a funded policy, including out-of-bounds hires,
      ///      fire/rehire cycles, owner reclaims and the passage of time.
      contract PolicyHandler is Test {
          TwoWeeks public tw;
          HiringPolicy public policy;
          address public owner;
          address public agent;
          address[] internal workers;

          constructor(TwoWeeks tw_, HiringPolicy policy_, address owner_, address agent_) {
              tw = tw_;
              policy = policy_;
              owner = owner_;
              agent = agent_;
              for (uint256 i = 0; i < 3; i++) {
                  workers.push(makeAddr(string.concat("pworker", vm.toString(i))));
              }
          }

          function hire(uint256 w, uint256 rate, uint256 notice, uint256 deposit) external {
              rate = bound(rate, 0, 3_000);
              notice = bound(notice, 0, 1_000);
              deposit = bound(deposit, 0, 2_000_000);
              vm.prank(agent);
              policy.hire(workers[w % 3], rate, uint64(notice), deposit);
          }

          function fire(uint256 seed, bool byOwner) external {
              uint256[] memory ids = policy.hiredStreams();
              if (ids.length == 0) return;
              uint256 id = ids[seed % ids.length];
              if (byOwner) {
                  TwoWeeks.Stream memory s = tw.getStream(id);
                  if (s.stopAt != 0 || block.timestamp >= tw.endTime(id)) return;
                  vm.prank(owner);
              } else {
                  vm.prank(agent);
              }
              policy.giveNotice(id);
          }

          function ownerReclaim(uint256 seed, uint256 amount) external {
              uint256[] memory ids = policy.hiredStreams();
              if (ids.length == 0) return;
              uint256 id = ids[seed % ids.length];
              uint256 r = tw.reclaimable(id);
              if (r == 0) return;
              amount = bound(amount, 1, r);
              vm.prank(owner);
              policy.reclaim(id, amount);
          }

          function settle(uint256 seed) external {
              uint256[] memory ids = policy.hiredStreams();
              if (ids.length == 0) return;
              tw.withdraw(ids[seed % ids.length]);
          }

          function ownerUnfreeze() external {
              vm.prank(owner);
              policy.unfreeze();
          }

          function warp(uint256 secs) external {
              secs = bound(secs, 1, 2 hours);
              vm.warp(block.timestamp + secs);
          }
      }
      ```
      `contracts/test/invariant/PolicyInvariant.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../../src/TwoWeeks.sol";
      import {HiringPolicy} from "../../src/HiringPolicy.sol";
      import {PolicyHandler} from "./PolicyHandler.sol";

      contract PolicyInvariantTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          HiringPolicy internal policy;
          PolicyHandler internal h;
          address internal owner = makeAddr("owner");
          address internal agent = makeAddr("agent");

          function setUp() public {
              vm.warp(1_700_000_000);
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), makeAddr("lp"), 100);
              policy = new HiringPolicy(tw, owner, agent, 1_200_000, 2_000, 300, uint64(block.timestamp + 365 days), 3);
              token.mint(address(policy), 10_000_000); // funding path is unit-tested; the cap is what matters here
              h = new PolicyHandler(tw, policy, owner, agent);
              targetContract(address(h));
              bytes4[] memory sel = new bytes4[](6);
              sel[0] = PolicyHandler.hire.selector;
              sel[1] = PolicyHandler.fire.selector;
              sel[2] = PolicyHandler.ownerReclaim.selector;
              sel[3] = PolicyHandler.settle.selector;
              sel[4] = PolicyHandler.ownerUnfreeze.selector;
              sel[5] = PolicyHandler.warp.selector;
              targetSelector(FuzzSelector({addr: address(h), selectors: sel}));
          }

          /// committed is exactly the escrow the agent has locked and not had refunded.
          function invariant_committedMatchesLockedEscrow() public view {
              uint256[] memory ids = policy.hiredStreams();
              uint256 sum;
              for (uint256 i = 0; i < ids.length; i++) {
                  sum += tw.getStream(ids[i]).deposit;
              }
              assertEq(policy.committed(), sum);
          }

          /// Hire, fire, rehire can never lock more than the budget (paid wages included).
          function invariant_committedNeverExceedsBudget() public view {
              assertLe(policy.committed(), policy.budget());
          }
      }
      ```

- [ ] **Step 4: Write the signed-advance fuzz tests**
      `contracts/test/AdvanceSig.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../src/TwoWeeks.sol";

      contract AdvanceSigTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          address internal employer = makeAddr("employer");
          address internal lp = makeAddr("lp");
          address internal worker;
          uint256 internal workerPk;
          uint256 internal id;

          bytes32 internal constant DOMAIN_TYPEHASH =
              keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");

          function setUp() public {
              (worker, workerPk) = makeAddrAndKey("worker");
              vm.warp(1_700_000_000);
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), lp, 100);
              token.mint(employer, 10_000_000);
              token.mint(lp, 1_000_000);
              vm.prank(employer);
              token.approve(address(tw), type(uint256).max);
              vm.startPrank(lp);
              token.approve(address(tw), type(uint256).max);
              tw.depositLiquidity(500_000);
              vm.stopPrank();
              vm.prank(employer);
              id = tw.createStream(worker, 1000, 300, 600_000);
              vm.warp(block.timestamp + 10);
          }

          function _domain(uint256 chainId, address verifying) internal pure returns (bytes32) {
              return keccak256(abi.encode(DOMAIN_TYPEHASH, keccak256("TwoWeeks"), keccak256("1"), chainId, verifying));
          }

          function _sign(uint256 pk, bytes32 domain, uint256 amount, uint256 nonce, uint256 deadline)
              internal
              view
              returns (uint8 v, bytes32 r, bytes32 s)
          {
              bytes32 structHash = keccak256(abi.encode(tw.ADVANCE_TYPEHASH(), id, amount, nonce, deadline));
              return vm.sign(pk, keccak256(abi.encodePacked("\x19\x01", domain, structHash)));
          }

          function test_domainSeparatorMatchesSpec() public view {
              assertEq(tw.DOMAIN_SEPARATOR(), _domain(block.chainid, address(tw)));
          }

          function testFuzz_fundsGoOnlyToWorker(uint256 relayerSeed, uint256 amount) public {
              address relayer = makeAddr(string.concat("relayer", vm.toString(relayerSeed)));
              amount = bound(amount, 101, 300_000);
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), amount, 0, deadline);
              uint256 relayerBefore = token.balanceOf(relayer);
              uint256 workerBefore = token.balanceOf(worker);
              vm.prank(relayer);
              uint256 net = tw.advanceWithSig(id, amount, deadline, v, r, s);
              assertEq(token.balanceOf(relayer), relayerBefore);
              assertEq(token.balanceOf(worker), workerBefore + 10_000 + net);
              assertEq(net, amount - tw.advanceFee(amount));
          }

          function testFuzz_replayIsRejected(uint256 amount) public {
              amount = bound(amount, 101, 100_000);
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), amount, 0, deadline);
              tw.advanceWithSig(id, amount, deadline, v, r, s);
              assertEq(tw.nonces(worker), 1);
              vm.expectRevert(TwoWeeks.InvalidSignature.selector);
              tw.advanceWithSig(id, amount, deadline, v, r, s);
          }

          function testFuzz_expiredDeadlineIsRejected(uint256 late) public {
              late = bound(late, 1, 365 days);
              uint256 deadline = block.timestamp - 1;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), 1000, 0, deadline);
              vm.warp(block.timestamp + late);
              vm.expectRevert(TwoWeeks.SignatureExpired.selector);
              tw.advanceWithSig(id, 1000, deadline, v, r, s);
          }

          function testFuzz_wrongSignerIsRejected(uint256 pk) public {
              pk = bound(pk, 1, 115792089237316195423570985008687907852837564279074904382605163141518161494336);
              vm.assume(pk != workerPk);
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(pk, tw.DOMAIN_SEPARATOR(), 1000, 0, deadline);
              vm.expectRevert(TwoWeeks.InvalidSignature.selector);
              tw.advanceWithSig(id, 1000, deadline, v, r, s);
          }

          function testFuzz_wrongChainIdIsRejected(uint256 otherChain) public {
              vm.assume(otherChain != block.chainid);
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, _domain(otherChain, address(tw)), 1000, 0, deadline);
              vm.expectRevert(TwoWeeks.InvalidSignature.selector);
              tw.advanceWithSig(id, 1000, deadline, v, r, s);
          }

          function test_signatureMadeOnAnotherChainFailsAfterChainSwitch() public {
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), 1000, 0, deadline);
              vm.chainId(440050);
              vm.expectRevert(TwoWeeks.InvalidSignature.selector);
              tw.advanceWithSig(id, 1000, deadline, v, r, s);
          }

          function testFuzz_wrongVerifyingContractIsRejected(address other) public {
              vm.assume(other != address(tw));
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, _domain(block.chainid, other), 1000, 0, deadline);
              vm.expectRevert(TwoWeeks.InvalidSignature.selector);
              tw.advanceWithSig(id, 1000, deadline, v, r, s);
          }

          function testFuzz_amountTamperingIsRejected(uint256 signed, uint256 sent) public {
              signed = bound(signed, 101, 100_000);
              sent = bound(sent, 101, 100_000);
              vm.assume(signed != sent);
              uint256 deadline = block.timestamp + 600;
              (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), signed, 0, deadline);
              vm.expectRevert(TwoWeeks.InvalidSignature.selector);
              tw.advanceWithSig(id, sent, deadline, v, r, s);
          }
      }
      ```

- [ ] **Step 5: Write the agent-never-reverts fuzz tests**
      `contracts/test/PolicyFuzz.t.sol`:
      ```solidity
      // SPDX-License-Identifier: MIT
      pragma solidity 0.8.24;

      import {Test} from "forge-std/Test.sol";
      import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
      import {MockUSD8} from "../src/mocks/MockUSD8.sol";
      import {TwoWeeks} from "../src/TwoWeeks.sol";
      import {HiringPolicy} from "../src/HiringPolicy.sol";

      /// Spec D1: a request from the agent is never a revert, only a success or a logged refusal.
      contract PolicyFuzzTest is Test {
          MockUSD8 internal token;
          TwoWeeks internal tw;
          HiringPolicy internal policy;
          address internal owner = makeAddr("owner");
          address internal agent = makeAddr("agent");

          function setUp() public {
              vm.warp(1_700_000_000);
              token = new MockUSD8();
              tw = new TwoWeeks(IERC20(address(token)), makeAddr("lp"), 100);
              policy = new HiringPolicy(tw, owner, agent, 1_200_000, 2_000, 300, uint64(block.timestamp + 14 days), 3);
              token.mint(address(policy), 1_200_000);
          }

          function testFuzz_agentHireNeverReverts(address worker, uint256 rate, uint64 notice, uint256 deposit) public {
              uint256 before = policy.committed();
              vm.prank(agent);
              uint256 id = policy.hire(worker, rate, notice, deposit);
              if (id == 0) {
                  assertEq(policy.committed(), before);
                  assertEq(policy.refusals(), 1);
              } else {
                  assertEq(policy.committed(), before + deposit);
                  assertLe(policy.committed(), policy.budget());
              }
          }

          function testFuzz_agentOtherCallsNeverRevert(uint256 streamId, address to, uint256 amount, uint8 t) public {
              vm.startPrank(agent);
              assertFalse(policy.giveNotice(streamId));
              assertFalse(policy.sweep(to, amount));
              assertFalse(policy.reclaim(streamId, amount));
              vm.stopPrank();
              assertTrue(policy.frozen());
              vm.startPrank(agent);
              assertFalse(policy.setRefusalThreshold(t));
              assertFalse(policy.unfreeze());
              assertFalse(policy.revoke());
              vm.stopPrank();
              assertTrue(policy.frozen());
              assertFalse(policy.revoked());
          }
      }
      ```

- [ ] **Step 6: Run the full suite (THE GATE)**
      Run: `cd contracts && forge build && forge test && node ../tools/check-shanghai.mjs out`
      Expected: PASS. Every suite is `ok` and the summary shows `0 failed` (Smoke, TwoWeeks, TwoWeeksAdvance, HiringPolicy, AdvanceSig, PolicyFuzz, TwoWeeksInvariant, PolicyInvariant). The last line is `✓ <n> bytecode blobs checked: Shanghai-safe.` A failing invariant is a real finding: fix the contract against the spec, never weaken the invariant.

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**
      Message: `test(contracts): conservation, no-credit-risk, budget-cap invariants and signed-advance fuzz`
