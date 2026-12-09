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
