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
