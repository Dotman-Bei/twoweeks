// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {MockUSD8} from "../../src/mocks/MockUSD8.sol";
import {TwoWeeks} from "../../src/TwoWeeks.sol";

/// @dev Drives TwoWeeks with bounded, always-valid actions (fail_on_revert = true) and books every
///      token movement in ghost variables.
contract TwoWeeksHandler is Test {
    TwoWeeks public tw;
    MockUSD8 public token;
    address public lp;
    address[] internal employers;
    address[] internal workers;
    uint256[] public ids;

    uint256 public ghostDeposits;
    uint256 public ghostToWorker;
    uint256 public ghostToPool;
    uint256 public ghostRefunds;
    uint256 public ghostLpIn;
    uint256 public ghostLpOut;
    uint256 public ghostAdvNet;
    uint256 public ghostFees;

    constructor(TwoWeeks tw_, MockUSD8 token_, address lp_) {
        tw = tw_;
        token = token_;
        lp = lp_;
        for (uint256 i = 0; i < 3; i++) {
            address e = makeAddr(string.concat("employer", vm.toString(i)));
            address w = makeAddr(string.concat("worker", vm.toString(i)));
            employers.push(e);
            workers.push(w);
            token.mint(e, 1e15);
            vm.prank(e);
            token.approve(address(tw), type(uint256).max);
        }
        token.mint(lp, 1e15);
        vm.prank(lp);
        token.approve(address(tw), type(uint256).max);
    }

    function idsLength() external view returns (uint256) {
        return ids.length;
    }

    function _pick(uint256 seed) internal view returns (uint256) {
        return ids[seed % ids.length];
    }

    function _running(uint256 id) internal view returns (bool) {
        return tw.getStream(id).stopAt == 0 && block.timestamp < tw.endTime(id);
    }

    function create(uint256 e, uint256 w, uint256 rate, uint256 notice, uint256 extra) external {
        rate = bound(rate, 1, 1e6);
        notice = bound(notice, 1, 30 days);
        extra = bound(extra, 0, 1e12);
        uint256 dep = rate * notice + extra;
        vm.prank(employers[e % 3]);
        uint256 id = tw.createStream(workers[w % 3], rate, uint64(notice), dep);
        ids.push(id);
        ghostDeposits += dep;
    }

    function topUp(uint256 seed, uint256 amount) external {
        if (ids.length == 0) return;
        uint256 id = _pick(seed);
        if (!_running(id)) return;
        amount = bound(amount, 1, 1e12);
        vm.prank(tw.getStream(id).employer);
        tw.topUp(id, amount);
        ghostDeposits += amount;
    }

    function giveNotice(uint256 seed) external {
        if (ids.length == 0) return;
        uint256 id = _pick(seed);
        if (!_running(id)) return;
        vm.prank(tw.getStream(id).employer);
        ghostRefunds += tw.giveNotice(id);
    }

    function reclaim(uint256 seed, uint256 amount) external {
        if (ids.length == 0) return;
        uint256 id = _pick(seed);
        uint256 r = tw.reclaimable(id);
        if (r == 0) return;
        amount = bound(amount, 1, r);
        vm.prank(tw.getStream(id).employer);
        tw.reclaim(id, amount);
        ghostRefunds += amount;
    }

    function reclaimTooMuch(uint256 seed, uint256 extra) external {
        if (ids.length == 0) return;
        uint256 id = _pick(seed);
        uint256 r = tw.reclaimable(id);
        extra = bound(extra, 1, 1e12);
        vm.prank(tw.getStream(id).employer);
        vm.expectRevert(abi.encodeWithSelector(TwoWeeks.BelowGuarantee.selector, r));
        tw.reclaim(id, r + extra);
    }

    function withdraw(uint256 seed) external {
        if (ids.length == 0) return;
        (uint256 a, uint256 b) = tw.withdraw(_pick(seed));
        ghostToWorker += a;
        ghostToPool += b;
    }

    function advance(uint256 seed, uint256 amount) external {
        if (ids.length == 0) return;
        uint256 id = _pick(seed);
        (uint256 a, uint256 b) = tw.withdraw(id); // book the collection advance() would do first
        ghostToWorker += a;
        ghostToPool += b;
        uint256 cap = tw.advanceCapacity(id);
        if (cap == 0) return;
        amount = bound(amount, 1, cap);
        uint256 fee = tw.advanceFee(amount);
        if (amount - fee == 0 || amount - fee > tw.poolLiquidity()) return;
        vm.prank(tw.getStream(id).worker);
        ghostAdvNet += tw.advance(id, amount);
        ghostFees += fee;
    }

    function lpDeposit(uint256 amount) external {
        amount = bound(amount, 1, 1e12);
        vm.prank(lp);
        tw.depositLiquidity(amount);
        ghostLpIn += amount;
    }

    function lpWithdraw(uint256 amount) external {
        uint256 l = tw.poolLiquidity();
        if (l == 0) return;
        amount = bound(amount, 1, l);
        vm.prank(lp);
        tw.withdrawLiquidity(amount);
        ghostLpOut += amount;
    }

    function warp(uint256 secs) external {
        secs = bound(secs, 1, 2 days);
        vm.warp(block.timestamp + secs);
    }
}
