// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {TwoWeeks} from "../src/TwoWeeks.sol";
import {HiringPolicy} from "../src/HiringPolicy.sol";
import {MockUSD8} from "../src/mocks/MockUSD8.sol";

/// @notice Deploys TwoWeeks + HiringPolicy and writes ../deployments/<chainId>.json.
///   - Aevum testnet (44005) and the fork (440050): uses the real tUSD8.
///   - Plain anvil (31337) only: deploys MockUSD8 and mints 1,000 to OWNER and LP.
///   - Off the local chains it refuses anvil's public accounts as OWNER, AGENT or LP.
/// Env: OWNER, AGENT, LP (required); FEE_BPS=100, BUDGET=1200000, MAX_RATE=2000, MIN_NOTICE=300,
///      EXPIRY_SECONDS=1209600, REFUSAL_THRESHOLD=3 (defaults).
contract Deploy is Script {
    address constant AEVUM_TUSD8 = 0x456569838f1d43009A91ebA4263147Afd7233483;
    uint256 constant ANVIL_CHAIN = 31337;
    uint256 constant FORK_CHAIN = 440050;
    string constant ANVIL_MNEMONIC = "test test test test test test test test test test test junk";

    struct Config {
        address owner;
        address agent;
        address lp;
        uint16 feeBps;
        uint256 budget;
        uint256 maxRate;
        uint64 minNotice;
        uint64 expirySeconds;
        uint8 threshold;
    }

    function run() external returns (TwoWeeks tw, HiringPolicy policy, address token) {
        return deployWith(config());
    }

    function config() public view returns (Config memory c) {
        c.owner = vm.envAddress("OWNER");
        c.agent = vm.envAddress("AGENT");
        c.lp = vm.envAddress("LP");
        c.feeBps = uint16(vm.envOr("FEE_BPS", uint256(100)));
        c.budget = vm.envOr("BUDGET", uint256(1_200_000));
        c.maxRate = vm.envOr("MAX_RATE", uint256(2_000));
        c.minNotice = uint64(vm.envOr("MIN_NOTICE", uint256(300)));
        c.expirySeconds = uint64(vm.envOr("EXPIRY_SECONDS", uint256(1_209_600)));
        c.threshold = uint8(vm.envOr("REFUSAL_THRESHOLD", uint256(3)));
    }

    function deployWith(Config memory c) public returns (TwoWeeks tw, HiringPolicy policy, address token) {
        bool local = block.chainid == ANVIL_CHAIN || block.chainid == FORK_CHAIN;
        require(
            local || !(_isAnvil(c.owner) || _isAnvil(c.agent) || _isAnvil(c.lp)),
            "A role is a public anvil account. Use your own address."
        );
        bool hasTusd8 = AEVUM_TUSD8.code.length > 0;
        require(
            hasTusd8 || block.chainid == ANVIL_CHAIN,
            "tUSD8 not found on this chain. Check the RPC (Aevum testnet is 44005)."
        );

        vm.startBroadcast();
        if (hasTusd8) {
            token = AEVUM_TUSD8;
        } else {
            MockUSD8 mock = new MockUSD8();
            mock.mint(c.owner, 1_000e6);
            mock.mint(c.lp, 1_000e6);
            token = address(mock);
        }
        tw = new TwoWeeks(IERC20(token), c.lp, c.feeBps);
        policy = new HiringPolicy(
            tw, c.owner, c.agent, c.budget, c.maxRate, c.minNotice, uint64(block.timestamp) + c.expirySeconds, c.threshold
        );
        vm.stopBroadcast();

        _write(c, token, tw, policy);
        console.log("chainId      ", block.chainid);
        console.log("token        ", token);
        console.log("TwoWeeks     ", address(tw));
        console.log("HiringPolicy ", address(policy));
    }

    function _write(Config memory c, address token, TwoWeeks tw, HiringPolicy policy) internal {
        string memory k = "deployment";
        vm.serializeUint(k, "chainId", block.chainid);
        vm.serializeAddress(k, "token", token);
        vm.serializeAddress(k, "twoWeeks", address(tw));
        vm.serializeAddress(k, "hiringPolicy", address(policy));
        vm.serializeAddress(k, "owner", c.owner);
        vm.serializeAddress(k, "agent", c.agent);
        vm.serializeAddress(k, "lp", c.lp);
        vm.serializeUint(k, "feeBps", c.feeBps);
        string memory json = vm.serializeUint(k, "deployBlock", block.number);
        vm.writeJson(json, string.concat("../deployments/", vm.toString(block.chainid), ".json"));
    }

    function _isAnvil(address a) internal pure returns (bool) {
        for (uint32 i = 0; i < 10; i++) {
            if (vm.addr(vm.deriveKey(ANVIL_MNEMONIC, i)) == a) return true;
        }
        return false;
    }
}
