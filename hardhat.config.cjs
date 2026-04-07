require("dotenv").config();
require("@nomiclabs/hardhat-ethers");
require("@nomiclabs/hardhat-etherscan");

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const RPC_URL = process.env.RPC_URL || "https://testnet-rpc1.autheo.com";
const EXPLORER_API_KEY = process.env.EXPLORER_API_KEY || "";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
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
      url: RPC_URL,
      chainId: 785,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: EXPLORER_API_KEY || "abc",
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
};
