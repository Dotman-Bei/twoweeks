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
