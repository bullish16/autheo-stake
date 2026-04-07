const hre = require("hardhat");
const { ethers } = hre;

const TOKENS = [
  { name: "Ethereum", symbol: "ETH", decimals: 18 },
  { name: "BNB", symbol: "BNB", decimals: 18 },
  { name: "Solana", symbol: "SOL", decimals: 18 },
  { name: "Bitcoin", symbol: "BTC", decimals: 18 },
  { name: "XRP", symbol: "XRP", decimals: 18 },
  { name: "TRON", symbol: "TRX", decimals: 18 },
  { name: "Hyperliquid", symbol: "HYPE", decimals: 18 },
];

const TOTAL_SUPPLY = ethers.utils.parseEther("100000000");

function assertEnv() {
  if (!process.env.PRIVATE_KEY || !/^0x[0-9a-fA-F]{64}$/.test(process.env.PRIVATE_KEY)) {
    throw new Error("PRIVATE_KEY belum valid di .env. Isi format 0x<64 hex> agar deploy bisa jalan.");
  }
  if (!process.env.RPC_URL) {
    throw new Error("RPC_URL belum diisi di .env");
  }
}

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function verifyWithRetry(address, args, contract) {
  try {
    await wait(15000);
    await hre.run("verify:verify", {
      address,
      constructorArguments: args,
      contract,
    });
    console.log(`Verified: ${address}`);
  } catch (error) {
    const message = error?.message || String(error);
    if (
      message.toLowerCase().includes("already verified") ||
      message.toLowerCase().includes("already been verified")
    ) {
      console.log(`Already verified: ${address}`);
      return;
    }
    console.error(`Verify failed for ${address}:`, message);
  }
}

async function main() {
  assertEnv();

  const signers = await ethers.getSigners();
  if (!signers.length) {
    throw new Error("Tidak ada signer yang termuat. Pastikan PRIVATE_KEY ada di .env dan wallet punya native THEO untuk gas.");
  }

  const deployer = signers[0];
  console.log("Deployer:", deployer.address);

  const MockToken = await ethers.getContractFactory("MockToken");
  const RewardToken = await ethers.getContractFactory("RewardToken");
  const MultiTokenStaking = await ethers.getContractFactory("MultiTokenStaking");

  const rewardToken = await RewardToken.deploy(deployer.address);
  await rewardToken.deployed();
  const rewardTokenAddress = rewardToken.address;
  console.log("srTHEO:", rewardTokenAddress);

  const deployedTokens = {};
  for (const token of TOKENS) {
    const contract = await MockToken.deploy(
      token.name,
      token.symbol,
      token.decimals,
      TOTAL_SUPPLY,
      deployer.address
    );
    await contract.deployed();
    deployedTokens[token.symbol] = contract.address;
    console.log(`${token.symbol}: ${deployedTokens[token.symbol]}`);
  }

  const staking = await MultiTokenStaking.deploy(rewardTokenAddress, deployer.address);
  await staking.deployed();
  const stakingAddress = staking.address;
  console.log("Staking:", stakingAddress);

  await (await staking.setSupportedTokens(Object.values(deployedTokens), true)).wait();
  await (await rewardToken.transfer(stakingAddress, ethers.utils.parseEther("50000000"))).wait();

  console.log("Supported tokens set and reward funded.");

  await verifyWithRetry(
    rewardTokenAddress,
    [deployer.address],
    "contracts/RewardToken.sol:RewardToken"
  );

  for (const token of TOKENS) {
    await verifyWithRetry(
      deployedTokens[token.symbol],
      [token.name, token.symbol, token.decimals, TOTAL_SUPPLY.toString(), deployer.address],
      "contracts/MockToken.sol:MockToken"
    );
  }

  await verifyWithRetry(
    stakingAddress,
    [rewardTokenAddress, deployer.address],
    "contracts/MultiTokenStaking.sol:MultiTokenStaking"
  );

  console.log("\nDEPLOYMENT SUMMARY");
  console.log(JSON.stringify({ rewardToken: rewardTokenAddress, staking: stakingAddress, tokens: deployedTokens }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
