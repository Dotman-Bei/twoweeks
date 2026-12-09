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
