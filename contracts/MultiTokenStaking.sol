// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MultiTokenStaking is Ownable {
    using SafeERC20 for IERC20;

    struct UserInfo {
        uint256 amount;
        uint256 unclaimed;
        uint256 lastUpdate;
    }

    IERC20 public immutable rewardToken;
    uint256 public constant PRECISION = 1e18;
    uint256 public rewardPerSecondPerThousand = 1e15;

    address[] public supportedTokens;
    mapping(address => bool) public isSupportedToken;
    mapping(address => mapping(address => UserInfo)) public userInfo;

    event SupportedTokenSet(address indexed token, bool allowed);
    event Staked(address indexed user, address indexed token, uint256 amount);
    event Unstaked(address indexed user, address indexed token, uint256 amount);
    event RewardClaimed(address indexed user, uint256 amount);
    event RewardRateUpdated(uint256 newRewardPerSecondPerThousand);

    constructor(address rewardToken_, address owner_) Ownable(owner_) {
        rewardToken = IERC20(rewardToken_);
    }

    function supportedTokensLength() external view returns (uint256) {
        return supportedTokens.length;
    }

    function setSupportedToken(address token, bool allowed) external onlyOwner {
        if (allowed && !isSupportedToken[token]) {
            supportedTokens.push(token);
        }
        isSupportedToken[token] = allowed;
        emit SupportedTokenSet(token, allowed);
    }

    function setSupportedTokens(address[] calldata tokens, bool allowed) external onlyOwner {
        for (uint256 i = 0; i < tokens.length; i++) {
            if (allowed && !isSupportedToken[tokens[i]]) {
                supportedTokens.push(tokens[i]);
            }
            isSupportedToken[tokens[i]] = allowed;
            emit SupportedTokenSet(tokens[i], allowed);
        }
    }

    function setRewardRate(uint256 newRate) external onlyOwner {
        rewardPerSecondPerThousand = newRate;
        emit RewardRateUpdated(newRate);
    }

    function pendingReward(address account, address token) public view returns (uint256) {
        UserInfo memory info = userInfo[account][token];
        if (info.amount == 0) {
            return info.unclaimed;
        }

        uint256 elapsed = block.timestamp - info.lastUpdate;
        uint256 newlyAccrued = (elapsed * info.amount * rewardPerSecondPerThousand) / 1000 / PRECISION;
        return info.unclaimed + newlyAccrued;
    }

    function stake(address token, uint256 amount) external {
        require(isSupportedToken[token], "token not supported");
        require(amount > 0, "amount=0");

        UserInfo storage info = userInfo[msg.sender][token];
        info.unclaimed = pendingReward(msg.sender, token);
        info.lastUpdate = block.timestamp;
        info.amount += amount;

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        emit Staked(msg.sender, token, amount);
    }

    function unstake(address token, uint256 amount) external {
        require(amount > 0, "amount=0");
        UserInfo storage info = userInfo[msg.sender][token];
        require(info.amount >= amount, "insufficient stake");

        info.unclaimed = pendingReward(msg.sender, token);
        info.lastUpdate = block.timestamp;
        info.amount -= amount;

        IERC20(token).safeTransfer(msg.sender, amount);
        emit Unstaked(msg.sender, token, amount);
    }

    function claim() external {
        uint256 totalReward = 0;
        for (uint256 i = 0; i < supportedTokens.length; i++) {
            totalReward += _claimSpecificToken(msg.sender, supportedTokens[i]);
        }
        require(totalReward > 0, "no rewards");
        rewardToken.safeTransfer(msg.sender, totalReward);
        emit RewardClaimed(msg.sender, totalReward);
    }

    function claimForTokens(address[] calldata tokens) external {
        uint256 totalReward = 0;
        for (uint256 i = 0; i < tokens.length; i++) {
            totalReward += _claimSpecificToken(msg.sender, tokens[i]);
        }
        require(totalReward > 0, "no rewards");
        rewardToken.safeTransfer(msg.sender, totalReward);
        emit RewardClaimed(msg.sender, totalReward);
    }

    function rescueToken(address token, address to, uint256 amount) external onlyOwner {
        IERC20(token).safeTransfer(to, amount);
    }

    function _claimSpecificToken(address user, address token) internal returns (uint256) {
        UserInfo storage info = userInfo[user][token];
        uint256 reward = pendingReward(user, token);
        info.unclaimed = 0;
        info.lastUpdate = block.timestamp;
        return reward;
    }
}
