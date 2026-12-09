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
