require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

const TOKEN_SYMBOLS = ["ETH", "BNB", "SOL", "BTC", "XRP", "TRX", "HYPE"];
const EXPLORER_BASE = "https://testnet-explorer.autheo.com";
const MIN_DELAY = 7000;
const MAX_DELAY = 15000;
const MIN_TOKEN_AMOUNT = 5000;
const MAX_TOKEN_AMOUNT = 20000;
const MIN_NATIVE = "0.001";
const MAX_NATIVE = "0.02";

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomEth(min, max) {
  const minNum = Number(min);
  const maxNum = Number(max);
  const value = Math.random() * (maxNum - minNum) + minNum;
  return value.toFixed(6);
}

async function sleepRandom() {
  const ms = randInt(MIN_DELAY, MAX_DELAY);
  console.log(`Waiting ${ms}ms ...`);
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function getEOAAddresses(limit = 50) {
  const url = `${EXPLORER_BASE}/accounts`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch explorer accounts page: ${res.status}`);
  }
  const html = await res.text();
  const matches = [...html.matchAll(/\/address\/(0x[a-fA-F0-9]{40})/g)].map((m) => m[1]);
  const unique = [...new Set(matches)];
  return unique.slice(0, limit);
}

async function main() {
  const stakingAddress = process.env.STAKING_CONTRACT;
  const rewardTokenAddress = process.env.STAKING_REWARD_TOKEN;
  const tokenMap = JSON.parse(process.env.TOKEN_MAP_JSON || "{}");

  if (!stakingAddress || !rewardTokenAddress) {
    throw new Error("Set STAKING_CONTRACT and STAKING_REWARD_TOKEN in .env");
  }

  const [signer] = await ethers.getSigners();
  console.log("Bot wallet:", signer.address);

  const staking = await ethers.getContractAt("MultiTokenStaking", stakingAddress, signer);
  const rewardToken = await ethers.getContractAt("MockToken", rewardTokenAddress, signer);

  for (const symbol of TOKEN_SYMBOLS) {
    const tokenAddress = tokenMap[symbol];
    if (!tokenAddress) throw new Error(`Missing token for ${symbol} in TOKEN_MAP_JSON`);
    const token = await ethers.getContractAt("MockToken", tokenAddress, signer);

    for (let i = 0; i < 5; i++) {
      const amount = ethers.utils.parseEther(String(randInt(MIN_TOKEN_AMOUNT, MAX_TOKEN_AMOUNT)));
      const allowance = await token.allowance(signer.address, stakingAddress);
      if (allowance.lt(amount)) {
        console.log(`Approving ${symbol}...`);
        await (await token.approve(stakingAddress, ethers.constants.MaxUint256)).wait();
        await sleepRandom();
      }
      console.log(`Stake ${symbol} #${i + 1}`);
      await (await staking.stake(tokenAddress, amount)).wait();
      await sleepRandom();
    }
  }

  const addresses = await getEOAAddresses(50);
  console.log(`Sending native coin to ${addresses.length} addresses`);
  for (const to of addresses) {
    const amount = randomEth(MIN_NATIVE, MAX_NATIVE);
    const tx = await signer.sendTransaction({
      to,
      value: ethers.utils.parseEther(amount),
    });
    await tx.wait();
    console.log(`Sent ${amount} native to ${to}`);
    await sleepRandom();
  }

  console.log("Claiming rewards...");
  await (await staking.claim()).wait();
  const rewardBal = await rewardToken.balanceOf(signer.address);
  console.log("Reward balance:", ethers.utils.formatEther(rewardBal));
  await sleepRandom();

  for (const symbol of TOKEN_SYMBOLS) {
    const tokenAddress = tokenMap[symbol];
    for (let i = 0; i < 5; i++) {
      const amount = ethers.utils.parseEther(String(randInt(MIN_TOKEN_AMOUNT, MAX_TOKEN_AMOUNT)));
      const staked = await staking.userInfo(signer.address, tokenAddress);
      const unstakeAmount = amount.gt(staked.amount) ? staked.amount : amount;
      if (unstakeAmount.isZero()) {
        console.log(`No ${symbol} left to unstake`);
        continue;
      }
      console.log(`Unstake ${symbol} #${i + 1}`);
      await (await staking.unstake(tokenAddress, unstakeAmount)).wait();
      await sleepRandom();
    }
  }

  console.log("Bot flow complete.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
