// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {MockUSD8} from "../src/mocks/MockUSD8.sol";
import {TwoWeeks} from "../src/TwoWeeks.sol";

contract AdvanceSigTest is Test {
    MockUSD8 internal token;
    TwoWeeks internal tw;
    address internal employer = makeAddr("employer");
    address internal lp = makeAddr("lp");
    address internal worker;
    uint256 internal workerPk;
    uint256 internal id;

    bytes32 internal constant DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");

    function setUp() public {
        (worker, workerPk) = makeAddrAndKey("worker");
        vm.warp(1_700_000_000);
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
        vm.prank(employer);
        id = tw.createStream(worker, 1000, 300, 600_000);
        vm.warp(block.timestamp + 10);
    }

    function _domain(uint256 chainId, address verifying) internal pure returns (bytes32) {
        return keccak256(abi.encode(DOMAIN_TYPEHASH, keccak256("TwoWeeks"), keccak256("1"), chainId, verifying));
    }

    function _sign(uint256 pk, bytes32 domain, uint256 amount, uint256 nonce, uint256 deadline)
        internal
        view
        returns (uint8 v, bytes32 r, bytes32 s)
    {
        bytes32 structHash = keccak256(abi.encode(tw.ADVANCE_TYPEHASH(), id, amount, nonce, deadline));
        return vm.sign(pk, keccak256(abi.encodePacked("\x19\x01", domain, structHash)));
    }

    function test_domainSeparatorMatchesSpec() public view {
        assertEq(tw.DOMAIN_SEPARATOR(), _domain(block.chainid, address(tw)));
    }

    function testFuzz_fundsGoOnlyToWorker(uint256 relayerSeed, uint256 amount) public {
        address relayer = makeAddr(string.concat("relayer", vm.toString(relayerSeed)));
        amount = bound(amount, 101, 300_000);
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), amount, 0, deadline);
        uint256 relayerBefore = token.balanceOf(relayer);
        uint256 workerBefore = token.balanceOf(worker);
        vm.prank(relayer);
        uint256 net = tw.advanceWithSig(id, amount, deadline, v, r, s);
        assertEq(token.balanceOf(relayer), relayerBefore);
        assertEq(token.balanceOf(worker), workerBefore + 10_000 + net);
        assertEq(net, amount - tw.advanceFee(amount));
    }

    function testFuzz_replayIsRejected(uint256 amount) public {
        amount = bound(amount, 101, 100_000);
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), amount, 0, deadline);
        tw.advanceWithSig(id, amount, deadline, v, r, s);
        assertEq(tw.nonces(worker), 1);
        vm.expectRevert(TwoWeeks.InvalidSignature.selector);
        tw.advanceWithSig(id, amount, deadline, v, r, s);
    }

    function testFuzz_expiredDeadlineIsRejected(uint256 late) public {
        late = bound(late, 1, 365 days);
        uint256 deadline = block.timestamp - 1;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), 1000, 0, deadline);
        vm.warp(block.timestamp + late);
        vm.expectRevert(TwoWeeks.SignatureExpired.selector);
        tw.advanceWithSig(id, 1000, deadline, v, r, s);
    }

    function testFuzz_wrongSignerIsRejected(uint256 pk) public {
        pk = bound(pk, 1, 115792089237316195423570985008687907852837564279074904382605163141518161494336);
        vm.assume(pk != workerPk);
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(pk, tw.DOMAIN_SEPARATOR(), 1000, 0, deadline);
        vm.expectRevert(TwoWeeks.InvalidSignature.selector);
        tw.advanceWithSig(id, 1000, deadline, v, r, s);
    }

    function testFuzz_wrongChainIdIsRejected(uint256 otherChain) public {
        vm.assume(otherChain != block.chainid);
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, _domain(otherChain, address(tw)), 1000, 0, deadline);
        vm.expectRevert(TwoWeeks.InvalidSignature.selector);
        tw.advanceWithSig(id, 1000, deadline, v, r, s);
    }

    function test_signatureMadeOnAnotherChainFailsAfterChainSwitch() public {
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), 1000, 0, deadline);
        vm.chainId(440050);
        vm.expectRevert(TwoWeeks.InvalidSignature.selector);
        tw.advanceWithSig(id, 1000, deadline, v, r, s);
    }

    function testFuzz_wrongVerifyingContractIsRejected(address other) public {
        vm.assume(other != address(tw));
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, _domain(block.chainid, other), 1000, 0, deadline);
        vm.expectRevert(TwoWeeks.InvalidSignature.selector);
        tw.advanceWithSig(id, 1000, deadline, v, r, s);
    }

    function testFuzz_amountTamperingIsRejected(uint256 signed, uint256 sent) public {
        signed = bound(signed, 101, 100_000);
        sent = bound(sent, 101, 100_000);
        vm.assume(signed != sent);
        uint256 deadline = block.timestamp + 600;
        (uint8 v, bytes32 r, bytes32 s) = _sign(workerPk, tw.DOMAIN_SEPARATOR(), signed, 0, deadline);
        vm.expectRevert(TwoWeeks.InvalidSignature.selector);
        tw.advanceWithSig(id, sent, deadline, v, r, s);
    }
}
