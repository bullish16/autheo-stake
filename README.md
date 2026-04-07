# Autheo Testnet Staking Project

Project ini menyiapkan:
- 7 mock token: ETH, BNB, SOL, BTC, XRP, TRX, HYPE
- 1 reward token: srTHEO
- 1 kontrak staking multi-token untuk stake, unstake, claim reward
- script deploy + verify
- bot otomatis untuk stake, kirim native coin, claim, unstake

## Versi yang dipakai
Gunakan versi ini supaya stabil:
- Node.js: `22.22.1` atau `20.x`
- npm: `10.x`
- Hardhat: `2.22.16`
- ethers: `5.7.2`
- @openzeppelin/contracts: `5.6.1`

## Install
```bash
npm install
```

## Setup env
```bash
cp .env.example .env
```

Isi minimal sebelum deploy:
```env
RPC_URL=https://testnet-rpc1.autheo.com
PRIVATE_KEY=0xyour64hexprivatekey
EXPLORER_API_KEY=
```

Setelah deploy, isi juga:
```env
STAKING_REWARD_TOKEN=0x...
STAKING_CONTRACT=0x...
TOKEN_MAP_JSON={"ETH":"0x...","BNB":"0x...","SOL":"0x...","BTC":"0x...","XRP":"0x...","TRX":"0x...","HYPE":"0x..."}
```

## Command
```bash
npm run compile
npm run deploy
npm run bot
```

## Reward Logic
Jika stake 1000 token, reward = 0.001 srTHEO per detik.

## Checklist kalau bot gagal
- `PRIVATE_KEY` valid
- `STAKING_CONTRACT` valid
- `STAKING_REWARD_TOKEN` valid
- `TOKEN_MAP_JSON` lengkap 7 token
- wallet punya cukup mock token untuk stake
- wallet punya cukup native THEO untuk gas + 50x native send
- explorer bisa di-scrape untuk ambil kandidat EOA

## Catatan
- Token ETH/BNB/SOL/BTC/XRP/TRX/HYPE di project ini adalah mock ERC20.
- Bot sekarang skip duplicate address, zero address, dan address wallet sendiri.
- Kalau explorer cuma kasih sedikit address, bot tetap jalan dan kasih warning, tidak langsung crash.
