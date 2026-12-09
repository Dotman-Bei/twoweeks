// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {TwoWeeks} from "./TwoWeeks.sol";
import {IERC3009} from "./interfaces/IERC3009.sol";

/// @title HiringPolicy
/// @notice The AI hiring agent's employer contract. The owner funds it with one EIP-3009 signature and
///         bounds the agent (budget, rate cap, minimum notice, expiry, revoke). An out-of-bounds request
///         from the agent changes nothing: it emits `Refused` and adds a strike; at the threshold the
///         agent is frozen (no new hires). TwoWeeks' rules bind this contract like any employer, so no
///         freeze, revoke or owner action can touch an existing stream's escrow.
contract HiringPolicy is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Action {
        Hire,
        GiveNotice,
        Sweep,
        Reclaim,
        Unfreeze,
        SetThreshold,
        Revoke
    }

    enum Reason {
        Revoked,
        Frozen,
        Expired,
        InvalidWorker,
        InvalidTerms,
        RateAboveCap,
        NoticeBelowMin,
        OverBudget,
        InsufficientFunds,
        InvalidStream,
        NotPermitted
    }

    uint64 public constant MAX_NOTICE = 365 days;

    TwoWeeks public immutable twoWeeks;
    IERC20 public immutable token;
    address public immutable owner;
    address public immutable agent;
    uint256 public immutable budget;
    uint256 public immutable maxRate;
    uint64 public immutable minNotice;
    uint64 public immutable expiry;

    uint8 public refusalThreshold;
    uint256 public committed;
    uint256 public refusals;
    bool public frozen;
    bool public revoked;
    mapping(uint256 streamId => bool) public isHired;
    uint256[] private _hired;

    event Funded(bytes32 indexed fundingId, uint256 amount);
    event Hired(uint256 indexed streamId, address indexed worker, uint256 rate, uint64 notice, uint256 deposit);
    event NoticeRequested(uint256 indexed streamId, address indexed by, uint256 refund);
    event Refused(address indexed agent, uint8 indexed action, uint8 reason, address target, uint256 value);
    event AgentFrozen(address indexed agent, uint256 refusals);
    event AgentUnfrozen(address indexed agent);
    event AgentRevoked(address indexed agent);
    event RefusalThresholdSet(uint8 threshold);
    event Swept(address indexed to, uint256 amount);
    event EscrowReclaimed(uint256 indexed streamId, uint256 amount);

    error NotAuthorized();
    error ZeroAddress();
    error ZeroAmount();
    error InvalidConfig();
    error InvalidThreshold();
    error UnknownStream();

    constructor(
        TwoWeeks twoWeeks_,
        address owner_,
        address agent_,
        uint256 budget_,
        uint256 maxRate_,
        uint64 minNotice_,
        uint64 expiry_,
        uint8 refusalThreshold_
    ) {
        if (address(twoWeeks_) == address(0) || owner_ == address(0) || agent_ == address(0)) revert ZeroAddress();
        if (
            owner_ == agent_ || budget_ == 0 || maxRate_ == 0 || maxRate_ > type(uint128).max || minNotice_ == 0
                || minNotice_ > MAX_NOTICE || expiry_ <= block.timestamp || refusalThreshold_ == 0
        ) revert InvalidConfig();
        twoWeeks = twoWeeks_;
        token = twoWeeks_.token();
        owner = owner_;
        agent = agent_;
        budget = budget_;
        maxRate = maxRate_;
        minNotice = minNotice_;
        expiry = expiry_;
        refusalThreshold = refusalThreshold_;
    }

    // ------------------------------------------------------------------ funding

    /// @notice Pull `amount` from the owner with one EIP-3009 ReceiveWithAuthorization. Anyone may submit.
    function fundWithAuthorization(
        bytes32 fundingId,
        uint256 amount,
        uint256 validAfter,
        uint256 validBefore,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        IERC3009(address(token)).receiveWithAuthorization(
            owner, address(this), amount, validAfter, validBefore, fundingNonce(fundingId), v, r, s
        );
        emit Funded(fundingId, amount);
    }

    /// @notice The EIP-3009 nonce the owner signs for `fundingId` (binds the signature to this policy).
    function fundingNonce(bytes32 fundingId) public view returns (bytes32) {
        return keccak256(abi.encode(address(this), fundingId));
    }

    // ------------------------------------------------------------------ agent

    /// @notice Hire `worker` on a notice stream. Returns 0 (and logs a refusal) when out of bounds.
    function hire(address worker, uint256 rate, uint64 notice, uint256 deposit)
        external
        nonReentrant
        returns (uint256 streamId)
    {
        if (msg.sender != agent) revert NotAuthorized();
        Reason reason;
        bool refused = true;
        if (revoked) {
            reason = Reason.Revoked;
        } else if (frozen) {
            reason = Reason.Frozen;
        } else if (block.timestamp >= expiry) {
            reason = Reason.Expired;
        } else if (
            worker == address(0) || worker == owner || worker == agent || worker == address(this)
                || worker == address(twoWeeks)
        ) {
            reason = Reason.InvalidWorker;
        } else if (rate == 0 || notice == 0 || notice > MAX_NOTICE) {
            reason = Reason.InvalidTerms;
        } else if (rate > maxRate) {
            reason = Reason.RateAboveCap;
        } else if (notice < minNotice) {
            reason = Reason.NoticeBelowMin;
        } else if (deposit < rate * notice) {
            reason = Reason.InvalidTerms;
        } else if (deposit > budget - committed) {
            reason = Reason.OverBudget;
        } else if (token.balanceOf(address(this)) < deposit) {
            reason = Reason.InsufficientFunds;
        } else {
            refused = false;
        }
        if (refused) {
            _refuse(Action.Hire, reason, worker, deposit);
            return 0;
        }
        committed += deposit;
        token.forceApprove(address(twoWeeks), deposit);
        streamId = twoWeeks.createStream(worker, rate, notice, deposit);
        _hired.push(streamId);
        isHired[streamId] = true;
        emit Hired(streamId, worker, rate, notice, deposit);
    }

    /// @notice Start a hired worker's notice. The owner always may; the agent may unless revoked or
    ///         expired (a freeze does not stop it: notice is the worst the agent can do).
    function giveNotice(uint256 streamId) external nonReentrant returns (bool) {
        if (msg.sender == agent) {
            Reason reason;
            bool refused = true;
            if (revoked) {
                reason = Reason.Revoked;
            } else if (block.timestamp >= expiry) {
                reason = Reason.Expired;
            } else if (!isHired[streamId] || !_active(streamId)) {
                reason = Reason.InvalidStream;
            } else {
                refused = false;
            }
            if (refused) {
                _refuse(Action.GiveNotice, reason, address(0), streamId);
                return false;
            }
        } else if (msg.sender != owner) {
            revert NotAuthorized();
        }
        uint256 refund = twoWeeks.giveNotice(streamId);
        committed -= refund;
        emit NoticeRequested(streamId, msg.sender, refund);
        return true;
    }

    // ------------------------------------------------------------------ owner

    /// @notice Send unallocated funds (unspent budget and notice refunds) out of the policy.
    function sweep(address to, uint256 amount) external nonReentrant returns (bool) {
        if (!_ownerOrRefuse(Action.Sweep, to, amount)) return false;
        if (to == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        emit Swept(to, amount);
        token.safeTransfer(to, amount);
        return true;
    }

    /// @notice Reclaim escrow above a hired stream's guarantee (TwoWeeks enforces the bound).
    function reclaim(uint256 streamId, uint256 amount) external nonReentrant returns (bool) {
        if (!_ownerOrRefuse(Action.Reclaim, address(0), streamId)) return false;
        if (!isHired[streamId]) revert UnknownStream();
        twoWeeks.reclaim(streamId, amount);
        committed -= amount;
        emit EscrowReclaimed(streamId, amount);
        return true;
    }

    function unfreeze() external nonReentrant returns (bool) {
        if (!_ownerOrRefuse(Action.Unfreeze, address(0), 0)) return false;
        frozen = false;
        refusals = 0;
        emit AgentUnfrozen(agent);
        return true;
    }

    function setRefusalThreshold(uint8 threshold) external nonReentrant returns (bool) {
        if (!_ownerOrRefuse(Action.SetThreshold, address(0), threshold)) return false;
        if (threshold == 0) revert InvalidThreshold();
        refusalThreshold = threshold;
        emit RefusalThresholdSet(threshold);
        return true;
    }

    /// @notice Permanently end every agent power. Existing streams keep paying.
    function revoke() external nonReentrant returns (bool) {
        if (!_ownerOrRefuse(Action.Revoke, address(0), 0)) return false;
        revoked = true;
        emit AgentRevoked(agent);
        return true;
    }

    // ------------------------------------------------------------------ views

    function hiredStreams() external view returns (uint256[] memory) {
        return _hired;
    }

    function hiredCount() external view returns (uint256) {
        return _hired.length;
    }

    function budgetRemaining() external view returns (uint256) {
        return budget - committed;
    }

    // ------------------------------------------------------------------ internals

    function _active(uint256 streamId) private view returns (bool) {
        TwoWeeks.Stream memory st = twoWeeks.getStream(streamId);
        return st.stopAt == 0 && block.timestamp < twoWeeks.endTime(streamId);
    }

    function _ownerOrRefuse(Action action, address target, uint256 value) private returns (bool) {
        if (msg.sender == owner) return true;
        if (msg.sender == agent) {
            _refuse(action, Reason.NotPermitted, target, value);
            return false;
        }
        revert NotAuthorized();
    }

    function _refuse(Action action, Reason reason, address target, uint256 value) private {
        refusals += 1;
        emit Refused(agent, uint8(action), uint8(reason), target, value);
        if (!frozen && refusals >= refusalThreshold) {
            frozen = true;
            emit AgentFrozen(agent, refusals);
        }
    }
}
