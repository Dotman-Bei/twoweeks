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
