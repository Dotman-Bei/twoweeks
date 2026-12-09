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
