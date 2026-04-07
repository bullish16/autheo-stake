# Autheo Testnet Staking Project

Project ini menyiapkan:
- 7 mock token: ETH, BNB, SOL, BTC, XRP, TRX, HYPE
- 1 reward token: srTHEO
- 1 kontrak staking multi-token untuk stake, unstake, claim reward
- script deploy + verify
- bot otomatis untuk stake, kirim native coin, claim, unstake

## Reward Logic
Jika stake 1000 token, reward = 0.001 srTHEO per detik.
Secara formula di kontrak:
- `rewardPerSecondPerThousand = 1e15`
- 1000 token => 0.001 srTHEO/detik
- 1 token => 0.000001 srTHEO/detik

## Setup
```bash
cp .env.example .env
```
Isi `.env`:
```env
RPC_URL=https://testnet-rpc1.autheo.com
PRIVATE_KEY=...
EXPLORER_API_KEY=...
STAKING_REWARD_TOKEN=0x...
STAKING_CONTRACT=0x...
TOKEN_MAP_JSON={"ETH":"0x...","BNB":"0x...","SOL":"0x...","BTC":"0x...","XRP":"0x...","TRX":"0x...","HYPE":"0x..."}
```

## Compile
```bash
npx hardhat compile
```

## Deploy + Verify
```bash
npx hardhat run scripts/deploy.js --network autheoTestnet
```

## Run Bot
```bash
npx hardhat run scripts/bot.js --network autheoTestnet
```

## Catatan penting
- Bot mengandalkan scraping halaman explorer `/accounts` untuk ambil kandidat address EOA. Explorer bisa berubah HTML-nya sewaktu-waktu.
- Semua token di sini adalah mock ERC20, bukan bridge aset asli.
- Sebelum jalankan bot, pastikan wallet deployer punya cukup semua token mock dan native THEO untuk gas + transfer native.
- Kontrak reward harus punya saldo srTHEO cukup untuk claim.
