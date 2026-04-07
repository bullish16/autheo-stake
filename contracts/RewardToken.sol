// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./MockToken.sol";

contract RewardToken is MockToken {
    constructor(address initialOwner)
        MockToken("Staked Reward THEO", "srTHEO", 18, 100_000_000 ether, initialOwner)
    {}
}
