// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {Deploy} from "../script/Deploy.s.sol";
import {TwoWeeks} from "../src/TwoWeeks.sol";
import {HiringPolicy} from "../src/HiringPolicy.sol";

contract DeployTest is Test {
    address internal owner = makeAddr("owner");
    address internal agent = makeAddr("agent");
    address internal lp = makeAddr("lp");

    function _cfg() internal view returns (Deploy.Config memory) {
        return Deploy.Config({
            owner: owner,
            agent: agent,
            lp: lp,
            feeBps: 100,
            budget: 1_200_000,
            maxRate: 2_000,
            minNotice: 300,
            expirySeconds: 1_209_600,
            threshold: 3
        });
    }

    function test_localDeploy_usesMock_andWritesDeploymentJson() public {
        Deploy d = new Deploy();
        (TwoWeeks tw, HiringPolicy policy, address token) = d.deployWith(_cfg());
        assertEq(tw.lp(), lp);
        assertEq(tw.feeBps(), 100);
        assertEq(address(tw.token()), token);
        assertEq(address(policy.twoWeeks()), address(tw));
        assertEq(policy.owner(), owner);
        assertEq(policy.agent(), agent);
        assertEq(policy.budget(), 1_200_000);
        assertEq(policy.maxRate(), 2_000);
        assertEq(policy.minNotice(), 300);
        assertEq(policy.expiry(), block.timestamp + 1_209_600);
        assertEq(policy.refusalThreshold(), 3);
        string memory json = vm.readFile("../deployments/31337.json");
        assertEq(vm.parseJsonUint(json, ".chainId"), 31337);
        assertEq(vm.parseJsonAddress(json, ".twoWeeks"), address(tw));
        assertEq(vm.parseJsonAddress(json, ".hiringPolicy"), address(policy));
        assertEq(vm.parseJsonAddress(json, ".token"), token);
    }

    function test_refusesAnvilRolesOffLocal() public {
        Deploy d = new Deploy();
        Deploy.Config memory c = _cfg();
        c.agent = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8;
        vm.chainId(44005);
        vm.expectRevert(bytes("A role is a public anvil account. Use your own address."));
        d.deployWith(c);
    }

    function test_refusesMockOffAnvil() public {
        Deploy d = new Deploy();
        vm.chainId(12345);
        vm.expectRevert(bytes("tUSD8 not found on this chain. Check the RPC (Aevum testnet is 44005)."));
        d.deployWith(_cfg());
    }
}
