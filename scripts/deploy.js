import hre from "hardhat";

const TOKENS = [
  { name: "Ethereum", symbol: "ETH", decimals: 18 },
  { name: "BNB", symbol: "BNB", decimals: 18 },
  { name: "Solana", symbol: "SOL", decimals: 18 },
  { name: "Bitcoin", symbol: "BTC", decimals: 18 },
  { name: "XRP", symbol: "XRP", decimals: 18 },
  { name: "TRON", symbol: "TRX", decimals: 18 },
  { name: "Hyperliquid", symbol: "HYPE", decimals: 18 },
];

const TOTAL_SUPPLY = hre.ethers.parseEther("100000000");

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
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const MockToken = await hre.ethers.getContractFactory("MockToken");
  const RewardToken = await hre.ethers.getContractFactory("RewardToken");
  const MultiTokenStaking = await hre.ethers.getContractFactory("MultiTokenStaking");

  const rewardToken = await RewardToken.deploy(deployer.address);
  await rewardToken.waitForDeployment();
  const rewardTokenAddress = await rewardToken.getAddress();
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
    await contract.waitForDeployment();
    deployedTokens[token.symbol] = await contract.getAddress();
    console.log(`${token.symbol}: ${deployedTokens[token.symbol]}`);
  }

  const staking = await MultiTokenStaking.deploy(rewardTokenAddress, deployer.address);
  await staking.waitForDeployment();
  const stakingAddress = await staking.getAddress();
  console.log("Staking:", stakingAddress);

  await (await staking.setSupportedTokens(Object.values(deployedTokens), true)).wait();
  await (await rewardToken.transfer(stakingAddress, hre.ethers.parseEther("50000000"))).wait();

  console.log("Supported tokens set and reward funded.");

  await verifyWithRetry(
    rewardTokenAddress,
    [deployer.address],
    "contracts/RewardToken.sol:RewardToken"
  );

  for (const token of TOKENS) {
    await verifyWithRetry(
      deployedTokens[token.symbol],
      [token.name, token.symbol, token.decimals, TOTAL_SUPPLY, deployer.address],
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
