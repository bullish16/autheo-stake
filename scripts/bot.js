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
const STAKE_REPEAT = 5;
const UNSTAKE_REPEAT = 5;
const NATIVE_SEND_REPEAT = 50;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomEth(min, max) {
  const minNum = Number(min);
  const maxNum = Number(max);
  const value = Math.random() * (maxNum - minNum) + minNum;
  return value.toFixed(6);
}

function assertEnv() {
  if (!process.env.PRIVATE_KEY || !/^0x[0-9a-fA-F]{64}$/.test(process.env.PRIVATE_KEY)) {
    throw new Error("PRIVATE_KEY belum valid di .env. Isi format 0x<64 hex> agar bot bisa jalan.");
  }
  if (!process.env.STAKING_CONTRACT || !ethers.utils.isAddress(process.env.STAKING_CONTRACT)) {
    throw new Error("STAKING_CONTRACT belum valid di .env");
  }
  if (!process.env.STAKING_REWARD_TOKEN || !ethers.utils.isAddress(process.env.STAKING_REWARD_TOKEN)) {
    throw new Error("STAKING_REWARD_TOKEN belum valid di .env");
  }
}

async function sleepRandom() {
  const ms = randInt(MIN_DELAY, MAX_DELAY);
  console.log(`Waiting ${ms}ms ...`);
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function getEOAAddresses(limit = NATIVE_SEND_REPEAT, exclude = []) {
  const excluded = new Set(exclude.map((a) => a.toLowerCase()));
  const pages = ["/accounts", "/addresses"];
  const unique = [];

  for (const path of pages) {
    try {
      const url = `${EXPLORER_BASE}${path}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const html = await res.text();
      const matches = [...html.matchAll(/\/address\/(0x[a-fA-F0-9]{40})/g)].map((m) => m[1]);
      for (const addr of matches) {
        const lower = addr.toLowerCase();
        if (excluded.has(lower)) continue;
        if (lower === ethers.constants.AddressZero.toLowerCase()) continue;
        if (!unique.find((x) => x.toLowerCase() === lower)) unique.push(addr);
        if (unique.length >= limit) return unique;
      }
    } catch (error) {
      console.log(`Explorer scrape failed for ${path}: ${error.message}`);
    }
  }

  return unique;
}

async function ensureSufficientBalance(token, signerAddress, amount, symbol) {
  const balance = await token.balanceOf(signerAddress);
  if (balance.lt(amount)) {
    throw new Error(`Saldo ${symbol} tidak cukup. Butuh ${ethers.utils.formatEther(amount)}, punya ${ethers.utils.formatEther(balance)}`);
  }
}

async function maybeApprove(token, signerAddress, spender, amount, symbol) {
  const allowance = await token.allowance(signerAddress, spender);
  if (allowance.lt(amount)) {
    console.log(`Approving ${symbol}...`);
    await (await token.approve(spender, ethers.constants.MaxUint256)).wait();
    await sleepRandom();
  }
}

async function main() {
  assertEnv();

  const stakingAddress = process.env.STAKING_CONTRACT;
  const rewardTokenAddress = process.env.STAKING_REWARD_TOKEN;
  const tokenMap = JSON.parse(process.env.TOKEN_MAP_JSON || "{}");
  const signers = await ethers.getSigners();
  if (!signers.length) {
    throw new Error("Tidak ada signer yang termuat. Pastikan PRIVATE_KEY ada di .env.");
  }

  const signer = signers[0];
  console.log("Bot wallet:", signer.address);

  const staking = await ethers.getContractAt("MultiTokenStaking", stakingAddress, signer);
  const rewardToken = await ethers.getContractAt("MockToken", rewardTokenAddress, signer);

  for (const symbol of TOKEN_SYMBOLS) {
    const tokenAddress = tokenMap[symbol];
    if (!tokenAddress || !ethers.utils.isAddress(tokenAddress)) {
      throw new Error(`Missing/invalid token for ${symbol} in TOKEN_MAP_JSON`);
    }

    const token = await ethers.getContractAt("MockToken", tokenAddress, signer);
    for (let i = 0; i < STAKE_REPEAT; i++) {
      const amount = ethers.utils.parseEther(String(randInt(MIN_TOKEN_AMOUNT, MAX_TOKEN_AMOUNT)));
      await ensureSufficientBalance(token, signer.address, amount, symbol);
      await maybeApprove(token, signer.address, stakingAddress, amount, symbol);
      console.log(`Stake ${symbol} #${i + 1} amount=${ethers.utils.formatEther(amount)}`);
      await (await staking.stake(tokenAddress, amount)).wait();
      await sleepRandom();
    }
  }

  const gasBalance = await signer.getBalance();
  console.log(`Native balance: ${ethers.utils.formatEther(gasBalance)}`);

  const addresses = await getEOAAddresses(NATIVE_SEND_REPEAT, [signer.address, stakingAddress, rewardTokenAddress]);
  console.log(`EOA candidates found: ${addresses.length}`);
  for (const [index, to] of addresses.entries()) {
    const amount = randomEth(MIN_NATIVE, MAX_NATIVE);
    console.log(`Native send #${index + 1} -> ${to} amount=${amount}`);
    const tx = await signer.sendTransaction({
      to,
      value: ethers.utils.parseEther(amount),
    });
    await tx.wait();
    await sleepRandom();
  }

  if (addresses.length < NATIVE_SEND_REPEAT) {
    console.log(`Warning: explorer only returned ${addresses.length} usable addresses, not ${NATIVE_SEND_REPEAT}`);
  }

  console.log("Claiming rewards...");
  await (await staking.claim()).wait();
  const rewardBal = await rewardToken.balanceOf(signer.address);
  console.log("Reward balance:", ethers.utils.formatEther(rewardBal));
  await sleepRandom();

  for (const symbol of TOKEN_SYMBOLS) {
    const tokenAddress = tokenMap[symbol];
    for (let i = 0; i < UNSTAKE_REPEAT; i++) {
      const amount = ethers.utils.parseEther(String(randInt(MIN_TOKEN_AMOUNT, MAX_TOKEN_AMOUNT)));
      const staked = await staking.userInfo(signer.address, tokenAddress);
      const unstakeAmount = amount.gt(staked.amount) ? staked.amount : amount;
      if (unstakeAmount.isZero()) {
        console.log(`No ${symbol} left to unstake`);
        break;
      }
      console.log(`Unstake ${symbol} #${i + 1} amount=${ethers.utils.formatEther(unstakeAmount)}`);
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
