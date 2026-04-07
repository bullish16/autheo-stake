import dotenv from "dotenv";
import "@nomicfoundation/hardhat-ethers";
import "@nomicfoundation/hardhat-verify";

dotenv.config();

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const RPC_URL = process.env.RPC_URL || "https://testnet-rpc1.autheo.com";
const EXPLORER_API_KEY = process.env.EXPLORER_API_KEY || "";

const config = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    autheoTestnet: {
      type: "http",
      url: RPC_URL,
      chainId: 785,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: {
      autheoTestnet: EXPLORER_API_KEY,
    },
    customChains: [
      {
        network: "autheoTestnet",
        chainId: 785,
        urls: {
          apiURL: "https://testnet-explorer.autheo.com/api",
          browserURL: "https://testnet-explorer.autheo.com",
        },
      },
    ],
  },
  sourcify: {
    enabled: false,
  },
};

export default config;
