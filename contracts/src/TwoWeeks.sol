// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @title TwoWeeks
/// @notice Per-second tUSD8 salary streams where firing only starts an escrowed notice period, plus a
///         single-LP pool that advances guaranteed-but-unaccrued pay with no credit risk.
/// @dev Amounts are token base units; `rate` is units per second. All math is integer and exact.
///      There is no admin, no pause, and no way to change a stream's rate, notice or worker.
contract TwoWeeks is ReentrancyGuard, EIP712 {
    using SafeERC20 for IERC20;

    struct Stream {
        address employer;
        address worker;
        uint256 rate;
        uint256 deposit;
        uint256 collected;
        uint256 owed;
        uint64 start;
        uint64 notice;
        uint64 stopAt;
    }

    uint16 public constant MAX_FEE_BPS = 1000;
    uint64 public constant MAX_NOTICE = 365 days;
    bytes32 public constant ADVANCE_TYPEHASH =
        keccak256("Advance(uint256 streamId,uint256 amount,uint256 nonce,uint256 deadline)");

    IERC20 public immutable token;
    address public immutable lp;
    uint16 public immutable feeBps;

    uint256 public nextStreamId = 1;
    uint256 public poolLiquidity;
    mapping(address worker => uint256) public nonces;
    mapping(uint256 id => Stream) private _streams;

    event StreamCreated(
        uint256 indexed id, address indexed employer, address indexed worker, uint256 rate, uint64 notice, uint256 deposit
    );
    event ToppedUp(uint256 indexed id, uint256 amount);
    event NoticeGiven(uint256 indexed id, uint64 endsAt, uint256 refund);
    event Reclaimed(uint256 indexed id, uint256 amount);
    event Withdrawn(uint256 indexed id, address indexed worker, uint256 toWorker, uint256 toPool);
    event Advanced(uint256 indexed id, address indexed worker, uint256 amount, uint256 fee, uint256 net);
    event LiquidityDeposited(address indexed lp, uint256 amount);
    event LiquidityWithdrawn(address indexed lp, uint256 amount);

    error ZeroAddress();
    error ZeroAmount();
    error InvalidTerms();
    error Underfunded(uint256 required);
    error FeeTooHigh();
    error UnknownStream();
    error NotEmployer();
    error NotWorker();
    error NotLp();
    error NoticeAlreadyGiven();
    error StreamEnded();
    error BelowGuarantee(uint256 reclaimable);
    error AdvanceTooLarge(uint256 capacity);
    error InsufficientLiquidity(uint256 available);
    error SignatureExpired();
    error InvalidSignature();

    constructor(IERC20 token_, address lp_, uint16 feeBps_) EIP712("TwoWeeks", "1") {
        if (address(token_) == address(0) || lp_ == address(0)) revert ZeroAddress();
        if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
        token = token_;
        lp = lp_;
        feeBps = feeBps_;
    }

    // ------------------------------------------------------------------ employer

    /// @notice Open a stream to `worker`. The escrow must cover at least one full notice window.
    function createStream(address worker, uint256 rate, uint64 notice, uint256 deposit)
        external
        nonReentrant
        returns (uint256 id)
    {
        if (worker == address(0)) revert ZeroAddress();
        if (rate == 0 || notice == 0 || notice > MAX_NOTICE || worker == msg.sender) revert InvalidTerms();
        uint256 required = rate * notice;
        if (deposit < required) revert Underfunded(required);
        id = nextStreamId++;
        _streams[id] = Stream({
            employer: msg.sender,
            worker: worker,
            rate: rate,
            deposit: deposit,
            collected: 0,
            owed: 0,
            start: uint64(block.timestamp),
            notice: notice,
            stopAt: 0
        });
        emit StreamCreated(id, msg.sender, worker, rate, notice, deposit);
        token.safeTransferFrom(msg.sender, address(this), deposit);
    }

    /// @notice Add escrow to a running stream (before notice, before it runs dry).
    function topUp(uint256 id, uint256 amount) external nonReentrant {
        Stream storage st = _get(id);
        if (msg.sender != st.employer) revert NotEmployer();
        if (amount == 0) revert ZeroAmount();
        if (st.stopAt != 0) revert NoticeAlreadyGiven();
        if (block.timestamp >= _depletion(st)) revert StreamEnded();
        st.deposit += amount;
        emit ToppedUp(id, amount);
        token.safeTransferFrom(msg.sender, address(this), amount);
    }

    /// @notice Fire the worker: the stream now ends `notice` seconds from now (or earlier if the escrow
    ///         runs out first). Everything above the final pay is refunded to the employer at once.
    function giveNotice(uint256 id) external nonReentrant returns (uint256 refund) {
        Stream storage st = _get(id);
        if (msg.sender != st.employer) revert NotEmployer();
        if (st.stopAt != 0) revert NoticeAlreadyGiven();
        if (block.timestamp >= _depletion(st)) revert StreamEnded();
        st.stopAt = uint64(block.timestamp) + st.notice;
        uint256 e = _end(st);
        refund = st.deposit - st.rate * (e - st.start);
        st.deposit -= refund;
        emit NoticeGiven(id, uint64(e), refund);
        if (refund > 0) token.safeTransfer(st.employer, refund);
    }

    /// @notice Take back escrow that is not needed to keep the notice guarantee.
    function reclaim(uint256 id, uint256 amount) external nonReentrant {
        Stream storage st = _get(id);
        if (msg.sender != st.employer) revert NotEmployer();
        if (amount == 0) revert ZeroAmount();
        uint256 r = _reclaimable(st);
        if (amount > r) revert BelowGuarantee(r);
        st.deposit -= amount;
        emit Reclaimed(id, amount);
        token.safeTransfer(st.employer, amount);
    }

    // ------------------------------------------------------------------ worker

    /// @notice Pay out everything accrued: the pool's advance lien first, the worker after.
    ///         Anyone may call it; the money only ever goes to the worker (and the pool).
    function withdraw(uint256 id) external nonReentrant returns (uint256 toWorker, uint256 toPool) {
        return _withdraw(id, _get(id));
    }

    /// @notice Draw `amount` of guaranteed-but-unaccrued pay now, less the fee. The stream repays the pool.
    function advance(uint256 id, uint256 amount) external nonReentrant returns (uint256 net) {
        Stream storage st = _get(id);
        if (msg.sender != st.worker) revert NotWorker();
        net = _advance(id, st, amount);
    }

    /// @notice `advance` with the worker's EIP-712 signature, so a relayer can pay the gas.
    ///         The net amount always goes to the stream's worker: there is no recipient parameter.
    function advanceWithSig(uint256 id, uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s)
        external
        nonReentrant
        returns (uint256 net)
    {
        Stream storage st = _get(id);
        if (block.timestamp > deadline) revert SignatureExpired();
        bytes32 digest =
            _hashTypedDataV4(keccak256(abi.encode(ADVANCE_TYPEHASH, id, amount, nonces[st.worker], deadline)));
        (address signer, ECDSA.RecoverError err,) = ECDSA.tryRecover(digest, v, r, s);
        if (err != ECDSA.RecoverError.NoError || signer != st.worker) revert InvalidSignature();
        nonces[st.worker] += 1;
        net = _advance(id, st, amount);
    }

    // ------------------------------------------------------------------ pool

    function depositLiquidity(uint256 amount) external nonReentrant {
        if (msg.sender != lp) revert NotLp();
        if (amount == 0) revert ZeroAmount();
        poolLiquidity += amount;
        emit LiquidityDeposited(msg.sender, amount);
        token.safeTransferFrom(msg.sender, address(this), amount);
    }

    function withdrawLiquidity(uint256 amount) external nonReentrant {
        if (msg.sender != lp) revert NotLp();
        if (amount == 0) revert ZeroAmount();
        if (amount > poolLiquidity) revert InsufficientLiquidity(poolLiquidity);
        poolLiquidity -= amount;
        emit LiquidityWithdrawn(msg.sender, amount);
        token.safeTransfer(msg.sender, amount);
    }

    // ------------------------------------------------------------------ views

    function getStream(uint256 id) external view returns (Stream memory) {
        return _get(id);
    }

    function endTime(uint256 id) external view returns (uint256) {
        return _end(_get(id));
    }

    function accrued(uint256 id) external view returns (uint256) {
        return _accrued(_get(id));
    }

    function pending(uint256 id) external view returns (uint256) {
        Stream storage st = _get(id);
        return _accrued(st) - st.collected;
    }

    function withdrawable(uint256 id) external view returns (uint256 toWorker, uint256 toPool) {
        Stream storage st = _get(id);
        uint256 p = _accrued(st) - st.collected;
        toPool = p < st.owed ? p : st.owed;
        toWorker = p - toPool;
    }

    function guaranteedEnd(uint256 id) external view returns (uint256) {
        return _guaranteedEnd(_get(id));
    }

    function guaranteedPay(uint256 id) external view returns (uint256) {
        return _guaranteedPay(_get(id));
    }

    /// @notice The most a worker can advance right now (what `advance` will accept after it collects).
    function advanceCapacity(uint256 id) external view returns (uint256) {
        Stream storage st = _get(id);
        uint256 p = _accrued(st) - st.collected;
        uint256 g = _guaranteedPay(st);
        if (st.owed > p) {
            uint256 shortfall = st.owed - p;
            return g > shortfall ? g - shortfall : 0;
        }
        return g;
    }

    function reclaimable(uint256 id) external view returns (uint256) {
        return _reclaimable(_get(id));
    }

    /// @notice Fee on an advance of `amount`, rounded up in the pool's favour.
    function advanceFee(uint256 amount) public view returns (uint256) {
        return (amount * feeBps + 9_999) / 10_000;
    }

    // solhint-disable-next-line func-name-mixedcase
    function DOMAIN_SEPARATOR() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    // ------------------------------------------------------------------ internals

    function _get(uint256 id) private view returns (Stream storage st) {
        st = _streams[id];
        if (st.employer == address(0)) revert UnknownStream();
    }

    function _depletion(Stream storage st) private view returns (uint256) {
        return uint256(st.start) + st.deposit / st.rate;
    }

    function _end(Stream storage st) private view returns (uint256) {
        uint256 d = _depletion(st);
        if (st.stopAt != 0 && st.stopAt < d) return st.stopAt;
        return d;
    }

    function _accrued(Stream storage st) private view returns (uint256) {
        uint256 e = _end(st);
        uint256 t = block.timestamp < e ? block.timestamp : e;
        return st.rate * (t - st.start);
    }

    function _guaranteedEnd(Stream storage st) private view returns (uint256) {
        if (st.stopAt != 0) return _end(st);
        uint256 d = _depletion(st);
        uint256 w = block.timestamp + st.notice;
        return d < w ? d : w;
    }

    function _guaranteedPay(Stream storage st) private view returns (uint256) {
        uint256 g = _guaranteedEnd(st);
        return g > block.timestamp ? st.rate * (g - block.timestamp) : 0;
    }

    function _reclaimable(Stream storage st) private view returns (uint256) {
        if (st.stopAt == 0 && block.timestamp < _depletion(st)) {
            uint256 unaccrued = st.deposit - st.rate * (block.timestamp - st.start);
            uint256 reserve = st.rate * st.notice;
            return unaccrued > reserve ? unaccrued - reserve : 0;
        }
        return st.deposit - st.rate * (_end(st) - st.start);
    }

    function _withdraw(uint256 id, Stream storage st) private returns (uint256 toWorker, uint256 toPool) {
        uint256 p = _accrued(st) - st.collected;
        if (p == 0) return (0, 0);
        toPool = p < st.owed ? p : st.owed;
        toWorker = p - toPool;
        st.collected += p;
        st.owed -= toPool;
        poolLiquidity += toPool;
        emit Withdrawn(id, st.worker, toWorker, toPool);
        if (toWorker > 0) token.safeTransfer(st.worker, toWorker);
    }

    function _advance(uint256 id, Stream storage st, uint256 amount) private returns (uint256 net) {
        if (amount == 0) revert ZeroAmount();
        _withdraw(id, st);
        uint256 g = _guaranteedPay(st);
        if (st.owed + amount > g) revert AdvanceTooLarge(g > st.owed ? g - st.owed : 0);
        uint256 fee = advanceFee(amount);
        net = amount - fee;
        if (net == 0) revert ZeroAmount();
        if (net > poolLiquidity) revert InsufficientLiquidity(poolLiquidity);
        poolLiquidity -= net;
        st.owed += amount;
        emit Advanced(id, st.worker, amount, fee, net);
        token.safeTransfer(st.worker, net);
    }
}
