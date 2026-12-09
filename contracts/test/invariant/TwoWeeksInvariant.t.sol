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
