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

Cek:
```bash
node -v
npm -v
```

## Install
```bash
npm install
```

## Reward Logic
Jika stake 1000 token, reward = 0.001 srTHEO per detik.
Secara formula di kontrak:
- `rewardPerSecondPerThousand = 1e15`
- 1000 token => 0.001 srTHEO/detik
- 1 token => 0.000001 srTHEO/detik

## Setup env
```bash
cp .env.example .env
```

Isi `.env` minimal:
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

## Compile
```bash
npm run compile
```

## Deploy + Verify
```bash
npm run deploy
```

## Run Bot
```bash
npm run bot
```

## Kalau deploy gagal
Checklist:
- `.env` sudah ada
- `PRIVATE_KEY` format benar: `0x` + 64 hex
- wallet punya native THEO untuk gas
- RPC bisa diakses
- explorer verify endpoint kadang delay, jadi verifikasi bisa sukses belakangan

## Catatan penting
- Bot mengandalkan scraping halaman explorer `/accounts` untuk ambil kandidat address EOA. Explorer bisa berubah HTML-nya sewaktu-waktu.
- Semua token di sini adalah mock ERC20, bukan bridge aset asli.
- Sebelum jalankan bot, pastikan wallet deployer punya cukup semua token mock dan native THEO untuk gas + transfer native.
- Kontrak reward harus punya saldo srTHEO cukup untuk claim.
