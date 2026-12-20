# Ballast

**A buyback is not a yield until you subtract the new supply.**

Ballast shows what holders of Solana protocol tokens really earn. It takes the money a protocol pays its token holders (buybacks, burns and revenue share) and subtracts the value of the new tokens the protocol releases over the same 90 days. The result is one number per token, the **net holder yield**, built from CoinGecko market data, DefiLlama holder revenue and direct reads from Solana.

| | |
|---|---|
| Live app | **https://ballast-yield.vercel.app** |
| Source code | https://github.com/VBryanKwandou/ballast |
| Demo video | https://x.com/nayrbryanGaming/status/2132018546746253749 (2:19 X cut) · [Full MP4 download (2:26)](https://github.com/VBryanKwandou/ballast/releases/download/demo-video/ballast-walkthrough.mp4) |
| Data stamp on Solana devnet | [`26yj9oDF…XccY8q`](https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet), slot 531,982,810 |
| Data as of | 11 December 2026, 17:33 UTC (stamped snapshot). The live board refreshes from CoinGecko at most once an hour, and the devnet stamp does not cover the live numbers |
| Languages | English (default for visitors from the US), Bahasa Indonesia, and 247 machine translations: 249 in total, picked automatically from the visitor's country and browser |
| Tests | 22 automated tests, all passing (`npm test`) |

**Language / Bahasa:** this README is written in English first. A full Indonesian version follows it: [Baca dalam Bahasa Indonesia](#bahasa-indonesia).

| | |
|---|---|
| ![Ballast home screen: what ORE pays holders against the new supply it releases, with the CoinGecko attribution and sources under the numbers](docs/screenshots/desktop-dark.png) | ![Token sheet: supply change, annualized net yield and the same without the one-day jump](docs/screenshots/detail.png) |
| ![The devnet stamp panel and the stamp transaction on Solana Explorer](docs/screenshots/devnet-stamp.png) | ![The long-tail table: tokens beyond the board, holder revenue marked no data](docs/screenshots/longtail.png) |

Additional screenshot: [Phone layout, dark theme](docs/screenshots/mobile-dark.png)

## 1. The metric

```
holder revenue  = DefiLlama dailyHoldersRevenue, summed over 90 days × 365/90
new supply      = (supply now − supply 90 days ago) × price × 365/90 + burned share of holder revenue
                  supply = CoinGecko market cap ÷ CoinGecko price
net holder yield = (holder revenue − new supply) ÷ market cap
```

Verdicts: **ballast** net ≥ 3%, **light** 0–3%, **cheap-looking trap** net ≤ 0 while the headline is ≥ 1%, **adrift** otherwise.
Where DefiLlama has no holder revenue, the app says **no data** (unknown), never $0.
The burn share (ORE 90%, Render and Geodnet 100%) is written by hand from each protocol's DefiLlama methodology; every row shows it with its source link and the date it was checked.
The token sheet shows the 90-day supply change before annualizing, the annualized net yield, and the same yield with the largest one-day supply jump removed.

## 2. How CoinGecko API is used

CoinGecko is Ballast's core data source. Every market cap, price, supply figure, history point and mint address on the board comes from the CoinGecko Pro API (`https://pro-api.coingecko.com/api/v3`), and CoinGecko's onchain endpoint is what lets a visitor check any Solana token by its mint address.

### 2.1 Endpoints

| Endpoint | Called by | Parameters | Fields Ballast reads |
|---|---|---|---|
| `GET /coins/markets` | `scripts/build-data.mjs` (once for all 16), `/api/snapshot` (once per refresh), `/api/check` (once per token checked) | `vs_currency=usd`, `ids=<16 ids>`, `per_page=250`, `price_change_percentage=24h,30d,1y` | `id`, `name`, `symbol`, `image`, `current_price`, `market_cap`, `fully_diluted_valuation`, `circulating_supply`, `total_supply`, `max_supply`, `price_change_percentage_30d_in_currency`, `price_change_percentage_1y_in_currency` |
| `GET /coins/{id}/market_chart` | build (16 calls, `days=730`), `/api/snapshot` (16 calls, `days=500`), `/api/check` (1 call, `days=200`) | `vs_currency=usd`, `interval=daily` | `prices`, `market_caps` |
| `GET /coins/{id}` | build only (16 calls) | `localization=false`, `tickers=false`, `market_data=false`, `community_data=false`, `developer_data=false`, `sparkline=false` | `detail_platforms.solana.contract_address` (the mint), `platforms.solana` (fallback), `categories`, `links.homepage[0]` |
| `GET /onchain/networks/solana/tokens/{mint}` | `/api/check` (1 call per token checked) | none | `data.attributes.coingecko_coin_id`, `name`, `symbol`, `image_url` |

### 2.2 What each part of the page gets from CoinGecko

| On the page | CoinGecko data behind it |
|---|---|
| Market cap column, detail header price, 30-day change | `/coins/markets` |
| Circulating supply 90 days ago and now, new supply per year | `market_chart` (`market_caps ÷ prices`) |
| Headline and net yield, both P/E figures | `market_chart` market cap at the evaluation time |
| 12-month chart in the detail sheet | `market_chart`, one point every 30 days |
| "Still locked" | `fully_diluted_valuation ÷ market_cap − 1` |
| Logos on the board, hero picker and wallet rows | `image` |
| Mint address, Solana Explorer link, onchain check | `/coins/{id}` → `detail_platforms.solana.contract_address` |
| "Check any Solana token" | `/onchain/networks/solana/tokens/{mint}` → coin id → markets and chart |
| Backtest | 730 days of `market_chart` for all 16 tokens |
| Wallet value | `current_price` × the amount read from Solana |

### 2.3 Call budget

| Job | CoinGecko calls | How often |
|---|---:|---|
| `npm run data` (full rebuild) | **33**: 1 markets + 16 charts + 16 coin details (the script prints the count) | By hand, before each stamp |
| `/api/snapshot` | 17: 1 markets + 16 charts | At most once an hour per edge cache (`s-maxage=3600`); between refreshes the cached answer is served, and for up to a day a stale answer is served while a new one is fetched (`stale-while-revalidate=86400`) |
| `/api/check` | 3: 1 onchain lookup + 1 markets + 1 chart (1 when the mint is not listed) | Once per mint per 15 minutes (`s-maxage=900`; 10 minutes for "not listed") |
| `/api/wallet` | 0 (prices come from the board already loaded) | – |

### 2.4 Authentication and key handling

- The key is read from the `COINGECKO_API_KEY` environment variable on the server (Vercel project settings in production, `.env` locally). `.env` is listed in `.gitignore`; `.env.example` holds only empty names.
- Requests send the key in the `x-cg-pro-api-key` header, never in the URL. As a second guard, error messages strip any `x_cg_pro_api_key=` query parameter before they are thrown.
- Only server code calls CoinGecko (`lib/sources.mjs`, `api/check.js`). The browser bundle contains no key and never calls CoinGecko directly.
- Without a key, `cgClient()` throws "COINGECKO_API_KEY missing"; the page then keeps showing the stamped snapshot.

### 2.5 Errors and retries

`getJSON()` in `lib/sources.mjs` makes up to four attempts. When CoinGecko answers 429 (rate limit) or a 5xx error, or when the network fails, it waits 600 ms × n² before attempt n + 1 (0.6 s, 2.4 s, 5.4 s). Any other 4xx answer (for example 404 for an unknown coin) stops at once, because asking again will not help. `tests/sources.test.mjs` checks both behaviours with a stubbed `fetch`. The API routes turn a final failure into HTTP 502 with the error text; the page treats that as "keep the saved snapshot".

### 2.6 Attribution

The hero, check result, and footer display "Powered by CoinGecko API" (`public/brand/coingecko-dark.png` and `public/brand/coingecko-light.png`) linked to https://www.coingecko.com/en/api alongside "On-chain data provided by GeckoTerminal" (`public/brand/geckoterminal-symbol.svg`) linked to https://www.geckoterminal.com. Each token's detail sheet also links to its CoinGecko page. Complete technical and legal notes are in [docs/README-full.md](docs/README-full.md).

### 2.7 Why CoinGecko fits this job

- **One consistent series.** Price and market cap for every day of the last two years, from one source, so circulating supply (market cap ÷ price) is consistent from the first day of the backtest to today.
- **Supply fields in one call.** Circulating, total and max supply plus FDV for all 16 tokens in a single `/coins/markets` request.
- **Solana mint addresses.** The coin detail maps each coin to its Solana mint, which Ballast then reads onchain.
- **Onchain lookup.** `/onchain/networks/solana/tokens/{mint}` turns any mint a visitor pastes into a CoinGecko coin, which is what makes the token check work beyond the 16 tokens on the board.

---

## 3. How Solana is used

Ballast uses Solana in three ways: it reads mint accounts on mainnet, it reads wallet balances on mainnet, and it stamps every published data set on devnet so the numbers can be verified later. It never asks a visitor to sign anything.

### 3.1 Mint accounts (mainnet)

At build time and for every token check, `solanaMint()` in `lib/sources.mjs` sends `getAccountInfo` with `encoding: "jsonParsed"` and `commitment: "confirmed"` to a mainnet RPC (`SOLANA_RPC_URL`, default `https://api.mainnet-beta.solana.com`). From the parsed mint it keeps:

| Field | Used for |
|---|---|
| `supply` and `decimals` | Onchain supply, compared with CoinGecko's total supply |
| `mintAuthority` | "Active" (more tokens can be minted) or "revoked" (supply capped onchain) |
| `freezeAuthority` | Shown in the mint table (only RENDER has one set) |
| account `owner` | Which token program the mint belongs to (SPL Token or Token-2022) |
| `context.slot` | The slot at which the read happened, published with the data |

### 3.2 Wallet balances (mainnet)

`/api/wallet?owner=<address>` calls `getTokenAccountsByOwner` twice, once for each token program:

| Program | Id |
|---|---|
| SPL Token | `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA` |
| Token-2022 | `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb` |

Both calls are needed: PUMP is a Token-2022 mint, so a wallet reader that only asked the original program would miss it. The route keeps the token accounts whose mint is on the board, adds up several accounts of the same mint, drops zero balances and returns `{ sym, mint, amount }` for each. The page then multiplies by the current price and combines the net yields. A test (`tests/wallet.test.mjs`) checks that both program ids are valid 32-byte public keys and match the official ones.

### 3.3 Wallet connection

- The page uses the official Solana wallet adapter (`@solana/wallet-adapter-react`) with Phantom, Solflare, Coinbase Wallet, Trust and Ledger adapters, plus every wallet that registers itself through the Wallet Standard.
- The connection provider points at mainnet (`https://api.mainnet-beta.solana.com`) because balances live there.
- Ballast reads only the public key. The code calls no signing method (`signMessage`, `signTransaction`, `sendTransaction`), so a connected wallet is never asked to approve anything beyond the connection itself.
- `autoConnect` reconnects a wallet the visitor connected before. "Disconnect" in the address menu ends it.

### 3.4 The devnet stamp

Every published data set is stamped with one Memo transaction on Solana devnet.

| Item | Value |
|---|---|
| Program | Memo, `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr` |
| Memo text | `ballast:v1 snapshot=<sha256> backtest=<sha256> at=<ISO time>` |
| Current stamp | `ballast:v1 snapshot=08ceabc60b651cf44a442a3d986b4a6fa04865fffe803d8125d7c626249dcf70 backtest=87081ed548c1c9bac6dae0f37fe468a649e2c130477254ea87385982c93bb4f1 at=2026-12-11T17:33:21.562Z` |
| Signature | `26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q` |
| Slot | 531,982,810 |
| Signer | `AUo5JFnRhLtD6PJaWDj98M2ZmHWbLPcrKiR2QPY95AG7` |
| Fee | 5,000 lamports (0.000005 SOL) |
| Stamped at | 11 December 2026, 17:47:33 UTC (14 minutes after the snapshot was built) |
| Explorer | https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet |

How the two hashes are made:

- **snapshot**: SHA-256 of `JSON.stringify(snapshot)` with the `sha256` field removed. The file carries that same hash in its own `sha256` field, and `scripts/attest.mjs` refuses to stamp if the two disagree.
- **backtest**: SHA-256 of the raw text of `backtest.json`.

The script reads the devnet keypair from a file path given in `BALLAST_DEVNET_KEYPAIR`, signs locally and never prints or stores the secret key. It checks that the signer holds at least two fees' worth of devnet SOL before it sends. It never requests an airdrop.

### 3.5 Verify the stamp yourself

**In the browser:** open the Method section and press **Verify now**. The page fetches `snapshot.json` and `backtest.json` with `cache: "no-store"`, hashes them with the Web Crypto API, asks `https://api.devnet.solana.com` for the transaction with `getTransaction`, finds the Memo instruction and checks that both hashes appear in it.

**From a terminal** (Node.js and curl; `sha256sum` is in coreutils, Git Bash and WSL):

```bash
# 1. hash of the backtest file as served
curl -s https://ballast-yield.vercel.app/data/backtest.json | sha256sum
# → 87081ed548c1c9bac6dae0f37fe468a649e2c130477254ea87385982c93bb4f1

# 2. hash of the snapshot without its own sha256 field
curl -s https://ballast-yield.vercel.app/data/snapshot.json | node -e "let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{const j=JSON.parse(t);delete j.sha256;console.log(require('crypto').createHash('sha256').update(JSON.stringify(j)).digest('hex'))})"
# → 08ceabc60b651cf44a442a3d986b4a6fa04865fffe803d8125d7c626249dcf70

# 3. the memo stored on devnet
curl -s https://api.devnet.solana.com -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"getTransaction","params":["26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q",{"encoding":"jsonParsed","maxSupportedTransactionVersion":0}]}' \
  | grep -o 'ballast:v1[^"\\]*'
# → ballast:v1 snapshot=08ceabc6… backtest=87081ed5… at=2026-12-11T17:33:21.562Z
```

All three were run against the live site on 12 December 2026 and matched.

### 3.6 Why devnet for the stamp

A stamp only needs to be public, ordered in time and impossible to edit afterwards. Devnet gives all three without spending real money, and anyone can read it with the public RPC. Devnet can in rare cases be reset; the stamp's details are therefore also kept in `public/data/attest.json` and in this repository's history, and the hashes can always be recomputed from the files.

---

## 4. Run it locally

### 4.1 Requirements

- Node.js 20 or newer and npm.
- Optional: a CoinGecko Pro API key for the live routes (`/api/snapshot`, `/api/check`). Without one, the page runs on the stamped snapshot and the wallet route still works.

### 4.2 Steps

```bash
git clone https://github.com/VBryanKwandou/ballast.git
cd ballast
npm install
cp .env.example .env        # then put your key after COINGECKO_API_KEY=
npm run dev                 # opens on http://localhost:5173
```

The dev server serves the four `api/*.js` routes itself (a small plugin in `vite.config.ts`) and loads `.env` into them, so everything works as in production. `/api/locale` answers `{ "country": null }` locally, so the page follows the browser language.

### 4.3 Environment variables

| Variable | Needed for | Default |
|---|---|---|
| `COINGECKO_API_KEY` | `npm run data`, `/api/snapshot`, `/api/check` | none (live routes answer 502 without it) |
| `SOLANA_RPC_URL` | Mint and wallet reads on mainnet | `https://api.mainnet-beta.solana.com` |
| `BALLAST_DEVNET_KEYPAIR` | `npm run attest` only: path to a devnet keypair JSON | `~/.config/solana/id.json` |
| `SOLANA_DEVNET_RPC` | `npm run attest` only | `https://api.devnet.solana.com` |

### 4.4 npm scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with the API routes |
| `npm run build` | Type-check (`tsc -b`) and production build into `dist/` |
| `npm run preview` | Serve `dist/` locally (static files only: the API routes are not mounted, so the page uses the stamped snapshot) |
| `npm run data` | Rebuild `public/data/snapshot.json`, `backtest.json` and `llama-map.json` from CoinGecko, DefiLlama and Solana |
| `npm run attest` | Stamp the current data files on Solana devnet and write `attest.json` |
| `npm run i18n` | Machine-translate missing strings into `public/i18n/` (all languages, or the codes given as arguments) |
| `npm test` | Run the 22 tests with Node's built-in test runner |

---

### .env.example

```
# CoinGecko Pro API key (Analyst plan or higher). Server-side only, never shipped to the browser.
COINGECKO_API_KEY=
# Optional: Solana mainnet RPC for mint and wallet reads (defaults to the public endpoint)
SOLANA_RPC_URL=
# Optional, only for `npm run attest`: path to a Solana devnet keypair JSON that pays the memo fee
# (defaults to ~/.config/solana/id.json, the Solana CLI default). Never commit the keypair itself.
BALLAST_DEVNET_KEYPAIR=
# Optional: devnet RPC for `npm run attest` (defaults to https://api.devnet.solana.com)
SOLANA_DEVNET_RPC=
```

## 5. Limits and known issues

- **Holder revenue is only as good as DefiLlama's classification.** Protocols that pay holders in ways DefiLlama does not track show zero; revisions on DefiLlama's side change past values.
- **Not investment advice.** Ballast reports historical and live protocol cashflow vs supply dilution; it is analytical tooling only, not financial or investment advice.
- **Circulating supply is CoinGecko's.** Unlocks and reclassifications look the same in market data. [docs/README-full.md](docs/README-full.md) shows which results depend on single days.
- **Burn shares are set by hand** for three tokens from their published mechanisms and need updating if a mechanism changes.
- **Multi-chain tokens** are measured on CoinGecko's supply across all chains, not only Solana.
- **The universe is hand-picked** in December 2026; the backtest therefore has survivorship bias.
- **The backtest is small**: 16 tokens, about 20 monthly periods, equal weights, no trading costs. Its strongest figure (t = 1.23) comes from overlapping windows.
- **`maxSupplyJump()` looks only at rises**, and counts a one-day spike that reverses the next day (PUMP on 20 November 2026) at its full size.
- **Live numbers are not stamped.** Only the snapshot of 11 December 2026 can be verified against devnet.
- **Public RPCs rate-limit**, so wallet reads can fail at busy moments without a private RPC.
- **Machine translations can be clumsy.** Numbers, token names and formulas are protected, but sentences in 247 languages have not been read by native speakers.
- **The hero picks its example automatically** (the cheap-looking trap that pays holders most without a one-day supply jump over 5%), so the first token shown can change when the live data change.

---

Everything else (walkthrough, every screen, token profiles, the full backtest, API reference, architecture, FAQ) is in [docs/README-full.md](docs/README-full.md).

---

# Bahasa Indonesia

Bagian ini adalah versi Bahasa Indonesia lengkap dari README di atas. Isi, tabel, dan angkanya sama. [Read in English](#ballast).

> **Catatan penulisan angka.** Bagian ini memakai titik sebagai pemisah desimal (7.24%) dan koma sebagai pemisah ribuan ($1,213.1M), sama seperti file data, kode, dan API. Dengan begitu setiap angka bisa dicocokkan langsung dengan `snapshot.json` tanpa diubah formatnya. M = juta, B = miliar, K = ribu.

**Buyback belum tentu imbal hasil sebelum dikurangi suplai baru.**

Ballast menunjukkan berapa yang benar-benar diterima pemegang token protokol Solana. Ballast mengambil uang yang dibayarkan protokol ke pemegang tokennya (buyback, burn, dan bagi hasil), lalu menguranginya dengan nilai token baru yang dilepas protokol dalam 90 hari yang sama. Hasilnya satu angka per token, yaitu **hasil bersih untuk pemegang**, yang dibangun dari data pasar CoinGecko, pendapatan pemegang dari DefiLlama, dan pembacaan langsung dari Solana.

| | |
|---|---|
| Aplikasi | **https://ballast-yield.vercel.app** |
| Demo | https://x.com/nayrbryanGaming/status/2132018546746253749 (versi X 2:19) · [Unduh MP4 penuh (2:26)](https://github.com/VBryanKwandou/ballast/releases/download/demo-video/ballast-walkthrough.mp4) |
| Kode sumber | https://github.com/VBryanKwandou/ballast |
| Cap data di Solana devnet | [`26yj9oDF…XccY8q`](https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet), slot 531,982,810 |
| Data per | 11 Desember 2026, 17:33 UTC (snapshot yang dicap); papan langsung diperbarui dari CoinGecko paling sering sekali per jam |
| Track | CoinGecko API × Solana, Analytics |
| Bahasa | Inggris (bawaan untuk pengunjung dari AS), Bahasa Indonesia, dan 247 terjemahan mesin: total 249, dipilih otomatis dari negara dan browser pengunjung |
| Tes | 22 tes otomatis, semuanya lulus (`npm test`) |

---

## 1. Metriknya

```
pendapatan pemegang = dailyHoldersRevenue DefiLlama, dijumlah 90 hari × 365/90
suplai baru         = (suplai sekarang − suplai 90 hari lalu) × harga × 365/90 + porsi burn dari pendapatan pemegang
                      suplai = market cap CoinGecko ÷ harga CoinGecko
net holder yield    = (pendapatan pemegang − suplai baru) ÷ market cap
```

Kalau DefiLlama tidak punya pendapatan pemegang, aplikasi menulis **tidak ada data** (tidak diketahui), bukan $0.
Porsi burn (ORE 90%, Render dan Geodnet 100%) ditulis manual dari metodologi DefiLlama tiap protokol; tiap baris menampilkan angka itu dengan tautan sumber dan tanggal dicek.
Panel tiap token menampilkan perubahan suplai 90 hari sebelum disetahunkan, net yield yang disetahunkan, dan yield yang sama tanpa lonjakan suplai satu hari terbesar.

## 2. Cara API CoinGecko dipakai

CoinGecko adalah sumber data inti Ballast. Setiap kapitalisasi pasar, harga, angka suplai, titik riwayat, dan alamat mint di papan berasal dari CoinGecko Pro API (`https://pro-api.coingecko.com/api/v3`), dan endpoint onchain CoinGecko-lah yang membuat pengunjung bisa mengecek token Solana apa pun lewat alamat mint-nya.

### 2.1 Endpoint

| Endpoint | Dipanggil oleh | Parameter | Field yang dibaca Ballast |
|---|---|---|---|
| `GET /coins/markets` | `scripts/build-data.mjs` (sekali untuk ke-16 token), `/api/snapshot` (sekali per penyegaran), `/api/check` (sekali per token yang dicek) | `vs_currency=usd`, `ids=<16 id>`, `per_page=250`, `price_change_percentage=24h,30d,1y` | `id`, `name`, `symbol`, `image`, `current_price`, `market_cap`, `fully_diluted_valuation`, `circulating_supply`, `total_supply`, `max_supply`, `price_change_percentage_30d_in_currency`, `price_change_percentage_1y_in_currency` |
| `GET /coins/{id}/market_chart` | build (16 panggilan, `days=730`), `/api/snapshot` (16 panggilan, `days=500`), `/api/check` (1 panggilan, `days=200`) | `vs_currency=usd`, `interval=daily` | `prices`, `market_caps` |
| `GET /coins/{id}` | hanya build (16 panggilan) | `localization=false`, `tickers=false`, `market_data=false`, `community_data=false`, `developer_data=false`, `sparkline=false` | `detail_platforms.solana.contract_address` (mint), `platforms.solana` (cadangan), `categories`, `links.homepage[0]` |
| `GET /onchain/networks/solana/tokens/{mint}` | `/api/check` (1 panggilan per token yang dicek) | tidak ada | `data.attributes.coingecko_coin_id`, `name`, `symbol`, `image_url` |

### 2.2 Data CoinGecko di balik setiap bagian halaman

| Di halaman | Data CoinGecko di baliknya |
|---|---|
| Kolom kapitalisasi pasar, harga di header detail, perubahan 30 hari | `/coins/markets` |
| Suplai beredar 90 hari lalu dan sekarang, suplai baru per tahun | `market_chart` (`market_caps ÷ prices`) |
| Hasil di permukaan dan hasil bersih, kedua angka P/E | Kapitalisasi pasar `market_chart` pada waktu evaluasi |
| Grafik 12 bulan di lembar detail | `market_chart`, satu titik tiap 30 hari |
| "Masih terkunci" | `fully_diluted_valuation ÷ market_cap − 1` |
| Logo di papan, pemilih token hero, dan baris wallet | `image` |
| Alamat mint, tautan Solana Explorer, cek onchain | `/coins/{id}` → `detail_platforms.solana.contract_address` |
| "Cek token Solana apa pun" | `/onchain/networks/solana/tokens/{mint}` → id koin → markets dan grafik |
| Uji balik | `market_chart` 730 hari untuk ke-16 token |
| Nilai wallet | `current_price` × jumlah yang dibaca dari Solana |

### 2.3 Anggaran panggilan

| Pekerjaan | Panggilan CoinGecko | Seberapa sering |
|---|---:|---|
| `npm run data` (build ulang penuh) | **33**: 1 markets + 16 grafik + 16 detail koin (skrip mencetak jumlahnya) | Manual, sebelum setiap pengecapan |
| `/api/snapshot` | 17: 1 markets + 16 grafik | Paling sering sekali per jam per cache edge (`s-maxage=3600`); di antara penyegaran, jawaban dari cache yang disajikan, dan sampai satu hari jawaban lama disajikan sambil jawaban baru diambil (`stale-while-revalidate=86400`) |
| `/api/check` | 3: 1 pencarian onchain + 1 markets + 1 grafik (1 kalau mint tidak terdaftar) | Sekali per mint per 15 menit (`s-maxage=900`; 10 menit untuk "tidak terdaftar") |
| `/api/wallet` | 0 (harga diambil dari papan yang sudah dimuat) | – |

### 2.4 Autentikasi dan penanganan key

- Key dibaca dari variabel lingkungan `COINGECKO_API_KEY` di server (pengaturan proyek Vercel di produksi, `.env` di komputer lokal). `.env` tercantum di `.gitignore`; `.env.example` hanya berisi nama-nama kosong.
- Permintaan mengirim key di header `x-cg-pro-api-key`, tidak pernah di URL. Sebagai pengaman kedua, pesan galat membuang parameter `x_cg_pro_api_key=` sebelum dilempar.
- Hanya kode server yang memanggil CoinGecko (`lib/sources.mjs`, `api/check.js`). Bundel browser tidak berisi key dan tidak pernah memanggil CoinGecko langsung.
- Tanpa key, `cgClient()` melempar "COINGECKO_API_KEY missing"; halaman lalu tetap menampilkan snapshot yang dicap.

### 2.5 Galat dan percobaan ulang

`getJSON()` di `lib/sources.mjs` mencoba paling banyak empat kali. Ketika CoinGecko menjawab 429 (batas permintaan) atau galat 5xx, atau ketika jaringan gagal, fungsi ini menunggu 600 ms × n² sebelum percobaan ke-n + 1 (0.6 detik, 2.4 detik, 5.4 detik). Jawaban 4xx lain (misalnya 404 untuk koin yang tidak dikenal) langsung berhenti, karena bertanya lagi tidak akan membantu. `tests/sources.test.mjs` menguji kedua perilaku itu dengan `fetch` tiruan. Route API mengubah kegagalan terakhir menjadi HTTP 502 berisi teks galatnya; halaman memperlakukannya sebagai "tetap pakai snapshot tersimpan".

### 2.6 Atribusi

Bagian hero, hasil cek token, dan footer menampilkan logo resmi "Powered by CoinGecko API" (`public/brand/coingecko-dark.png` dan `public/brand/coingecko-light.png`) bertaut ke https://www.coingecko.com/en/api bersama "On-chain data provided by GeckoTerminal" (`public/brand/geckoterminal-symbol.svg`) bertaut ke https://www.geckoterminal.com. Lembar detail setiap token juga bertaut ke halaman CoinGecko token tersebut. Catatan lengkap ada di [docs/README-full.md](docs/README-full.md#bahasa-indonesia).

### 2.7 Mengapa CoinGecko cocok untuk pekerjaan ini

- **Satu deret yang konsisten.** Harga dan kapitalisasi pasar untuk setiap hari dalam dua tahun terakhir dari satu sumber, sehingga suplai beredar (kapitalisasi ÷ harga) konsisten dari hari pertama uji balik sampai hari ini.
- **Field suplai dalam satu panggilan.** Suplai beredar, total, dan maksimum ditambah FDV untuk ke-16 token dalam satu permintaan `/coins/markets`.
- **Alamat mint Solana.** Detail koin memetakan setiap koin ke mint Solana-nya, yang lalu dibaca Ballast di onchain.
- **Pencarian onchain.** `/onchain/networks/solana/tokens/{mint}` mengubah mint apa pun yang ditempel pengunjung menjadi koin CoinGecko, dan itulah yang membuat cek token bekerja di luar 16 token papan.

---

## 3. Cara Solana dipakai

Ballast memakai Solana dengan tiga cara: membaca akun mint di mainnet, membaca saldo wallet di mainnet, dan mencap setiap set data yang diterbitkan di devnet supaya angkanya bisa diverifikasi kemudian. Ballast tidak pernah meminta pengunjung menandatangani apa pun.

### 3.1 Akun mint (mainnet)

Saat build dan pada setiap cek token, `solanaMint()` di `lib/sources.mjs` mengirim `getAccountInfo` dengan `encoding: "jsonParsed"` dan `commitment: "confirmed"` ke RPC mainnet (`SOLANA_RPC_URL`, bawaan `https://api.mainnet-beta.solana.com`). Dari mint yang sudah diurai, yang disimpan:

| Field | Dipakai untuk |
|---|---|
| `supply` dan `decimals` | Suplai onchain, dibandingkan dengan total suplai CoinGecko |
| `mintAuthority` | "Aktif" (token baru masih bisa dicetak) atau "dicabut" (suplai terkunci di onchain) |
| `freezeAuthority` | Ditampilkan di tabel mint (hanya RENDER yang punya) |
| `owner` akun | Program token pemilik mint itu (SPL Token atau Token-2022) |
| `context.slot` | Slot saat pembacaan terjadi, diterbitkan bersama data |

### 3.2 Saldo wallet (mainnet)

`/api/wallet?owner=<alamat>` memanggil `getTokenAccountsByOwner` dua kali, sekali untuk setiap program token:

| Program | Id |
|---|---|
| SPL Token | `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA` |
| Token-2022 | `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb` |

Kedua panggilan diperlukan: PUMP adalah mint Token-2022, jadi pembaca wallet yang hanya bertanya ke program asli akan melewatkannya. Route ini menyimpan akun token yang mint-nya ada di papan, menjumlahkan beberapa akun dengan mint yang sama, membuang saldo nol, dan mengembalikan `{ sym, mint, amount }` untuk masing-masing. Halaman lalu mengalikannya dengan harga terkini dan menggabungkan hasil bersihnya. Sebuah tes (`tests/wallet.test.mjs`) memastikan kedua id program adalah kunci publik 32 byte yang valid dan sama dengan id resminya.

### 3.3 Sambungan wallet

- Halaman memakai Solana wallet adapter resmi (`@solana/wallet-adapter-react`) dengan adapter Phantom, Solflare, Coinbase Wallet, Trust, dan Ledger, ditambah setiap wallet yang mendaftarkan diri lewat Wallet Standard.
- Penyedia koneksi diarahkan ke mainnet (`https://api.mainnet-beta.solana.com`) karena saldo ada di sana.
- Ballast hanya membaca kunci publik. Kode tidak memanggil metode tanda tangan apa pun (`signMessage`, `signTransaction`, `sendTransaction`), jadi wallet yang tersambung tidak pernah diminta menyetujui apa pun selain sambungan itu sendiri.
- `autoConnect` menyambungkan kembali wallet yang pernah disambungkan pengunjung. "Putuskan" di menu alamat mengakhirinya.

### 3.4 Cap di devnet

Setiap set data yang diterbitkan dicap dengan satu transaksi Memo di Solana devnet.

| Item | Nilai |
|---|---|
| Program | Memo, `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr` |
| Teks memo | `ballast:v1 snapshot=<sha256> backtest=<sha256> at=<waktu ISO>` |
| Cap saat ini | `ballast:v1 snapshot=08ceabc60b651cf44a442a3d986b4a6fa04865fffe803d8125d7c626249dcf70 backtest=87081ed548c1c9bac6dae0f37fe468a649e2c130477254ea87385982c93bb4f1 at=2026-12-11T17:33:21.562Z` |
| Signature | `26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q` |
| Slot | 531,982,810 |
| Penanda tangan | `AUo5JFnRhLtD6PJaWDj98M2ZmHWbLPcrKiR2QPY95AG7` |
| Biaya | 5,000 lamport (0.000005 SOL) |
| Dicap pada | 11 Desember 2026, 17:47:33 UTC (14 menit setelah snapshot dibangun) |
| Explorer | https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet |

Cara kedua hash dibuat:

- **snapshot**: SHA-256 dari `JSON.stringify(snapshot)` dengan field `sha256` dibuang. File ini membawa hash yang sama di field `sha256`-nya sendiri, dan `scripts/attest.mjs` menolak mencap kalau keduanya tidak sama.
- **backtest**: SHA-256 dari teks mentah `backtest.json`.

Skrip membaca keypair devnet dari path file yang diberikan di `BALLAST_DEVNET_KEYPAIR`, menandatangani secara lokal, dan tidak pernah mencetak atau menyimpan secret key. Skrip memastikan penanda tangan punya SOL devnet setidaknya untuk dua kali biaya sebelum mengirim. Skrip tidak pernah meminta airdrop.

### 3.5 Memverifikasi cap sendiri

**Di browser:** buka bagian Metode lalu tekan **Verifikasi sekarang**. Halaman mengambil `snapshot.json` dan `backtest.json` dengan `cache: "no-store"`, menghitung hash-nya dengan Web Crypto API, meminta transaksinya ke `https://api.devnet.solana.com` dengan `getTransaction`, mencari instruksi Memo, lalu memastikan kedua hash ada di dalamnya.

**Dari terminal** (Node.js dan curl; `sha256sum` ada di coreutils, Git Bash, dan WSL):

```bash
# 1. hash file backtest seperti yang disajikan
curl -s https://ballast-yield.vercel.app/data/backtest.json | sha256sum
# → 87081ed548c1c9bac6dae0f37fe468a649e2c130477254ea87385982c93bb4f1

# 2. hash snapshot tanpa field sha256 miliknya sendiri
curl -s https://ballast-yield.vercel.app/data/snapshot.json | node -e "let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{const j=JSON.parse(t);delete j.sha256;console.log(require('crypto').createHash('sha256').update(JSON.stringify(j)).digest('hex'))})"
# → 08ceabc60b651cf44a442a3d986b4a6fa04865fffe803d8125d7c626249dcf70

# 3. memo yang tersimpan di devnet
curl -s https://api.devnet.solana.com -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"getTransaction","params":["26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q",{"encoding":"jsonParsed","maxSupportedTransactionVersion":0}]}' \
  | grep -o 'ballast:v1[^"\\]*'
# → ballast:v1 snapshot=08ceabc6… backtest=87081ed5… at=2026-12-11T17:33:21.562Z
```

Ketiganya dijalankan terhadap situs langsung pada 12 Desember 2026 dan cocok.

### 3.6 Mengapa cap di devnet

Sebuah cap hanya perlu bersifat publik, berurutan menurut waktu, dan tidak bisa diubah setelahnya. Devnet memberi ketiganya tanpa menghabiskan uang sungguhan, dan siapa pun bisa membacanya lewat RPC publik. Dalam kasus yang jarang, devnet bisa di-reset; karena itu rincian cap juga disimpan di `public/data/attest.json` dan di riwayat repositori ini, dan hash-nya selalu bisa dihitung ulang dari filenya.

---

## 4. Menjalankan di komputer sendiri

### 4.1 Kebutuhan

- Node.js 20 atau lebih baru dan npm.
- Opsional: key CoinGecko Pro API untuk route langsung (`/api/snapshot`, `/api/check`). Tanpa key, halaman berjalan dengan snapshot yang dicap dan route wallet tetap bekerja.

### 4.2 Langkah

```bash
git clone https://github.com/VBryanKwandou/ballast.git
cd ballast
npm install
cp .env.example .env        # lalu isi key Anda setelah COINGECKO_API_KEY=
npm run dev                 # terbuka di http://localhost:5173
```

Server pengembangan menyajikan keempat route `api/*.js` sendiri (plugin kecil di `vite.config.ts`) dan memuat `.env` ke dalamnya, jadi semuanya bekerja seperti di produksi. `/api/locale` menjawab `{ "country": null }` di lokal, jadi halaman mengikuti bahasa browser.

### 4.3 Variabel lingkungan

| Variabel | Dibutuhkan untuk | Bawaan |
|---|---|---|
| `COINGECKO_API_KEY` | `npm run data`, `/api/snapshot`, `/api/check` | tidak ada (route langsung menjawab 502 tanpa key) |
| `SOLANA_RPC_URL` | Pembacaan mint dan wallet di mainnet | `https://api.mainnet-beta.solana.com` |
| `BALLAST_DEVNET_KEYPAIR` | Hanya `npm run attest`: path ke file JSON keypair devnet | `~/.config/solana/id.json` |
| `SOLANA_DEVNET_RPC` | Hanya `npm run attest` | `https://api.devnet.solana.com` |

### 4.4 Skrip npm

| Perintah | Fungsinya |
|---|---|
| `npm run dev` | Server pengembangan Vite dengan route API |
| `npm run build` | Cek tipe (`tsc -b`) dan build produksi ke `dist/` |
| `npm run preview` | Menyajikan `dist/` di lokal (hanya file statis: route API tidak dipasang, jadi halaman memakai snapshot yang dicap) |
| `npm run data` | Membangun ulang `public/data/snapshot.json`, `backtest.json`, dan `llama-map.json` dari CoinGecko, DefiLlama, dan Solana |
| `npm run attest` | Mencap file data saat ini di Solana devnet dan menulis `attest.json` |
| `npm run i18n` | Menerjemahkan mesin teks yang belum ada ke `public/i18n/` (semua bahasa, atau kode yang diberikan sebagai argumen) |
| `npm test` | Menjalankan 22 tes dengan test runner bawaan Node |

---

## 5. Batasan dan masalah yang diketahui

- **Pendapatan pemegang hanya sebaik klasifikasi DefiLlama.** Protokol yang membayar pemegang dengan cara yang tidak dilacak DefiLlama tampil sebagai nol; revisi di sisi DefiLlama mengubah nilai masa lalu.
- **Bukan saran investasi.** Ballast menyajikan perbandingan arus kas pemegang dan dilusi suplai sebagai alat analisis, bukan saran keuangan atau ajakan membeli/menjual token.
- **Suplai beredar adalah milik CoinGecko.** Unlock dan klasifikasi ulang terlihat sama di data pasar. Rincian hasil yang bergantung pada satu hari ada di [docs/README-full.md](docs/README-full.md#bahasa-indonesia).
- **Porsi bakar diisi manual** untuk tiga token berdasarkan mekanisme yang mereka terbitkan, dan perlu diperbarui kalau mekanismenya berubah.
- **Token multi-chain** diukur dengan suplai CoinGecko di semua chain, bukan hanya Solana.
- **Daftar token dipilih manual** pada Desember 2026; karena itu uji balik mengandung bias penyintas.
- **Uji baliknya kecil**: 16 token, sekitar 20 periode bulanan, bobot sama, tanpa biaya trading. Angka terkuatnya (t = 1.23) berasal dari jendela yang tumpang tindih.
- **`maxSupplyJump()` hanya melihat kenaikan**, dan menghitung lonjakan satu hari yang berbalik keesokan harinya (PUMP pada 20 November 2026) dengan ukuran penuh.
- **Angka langsung tidak dicap.** Hanya snapshot 11 Desember 2026 yang bisa diverifikasi terhadap devnet.
- **RPC publik membatasi permintaan**, jadi pembacaan wallet bisa gagal di saat sibuk tanpa RPC pribadi.
- **Terjemahan mesin bisa janggal.** Angka, nama token, dan rumus dilindungi, tetapi kalimat dalam 247 bahasa belum dibaca penutur aslinya.
- **Hero memilih contohnya secara otomatis** (token murah tapi jebakan yang paling besar membayar pemegang tanpa lonjakan suplai satu hari di atas 5%), jadi token pertama yang tampil bisa berganti ketika data langsung berubah.

---

Semua bagian lain (panduan, setiap layar, profil token, backtest lengkap, referensi API, arsitektur, FAQ) ada di [docs/README-full.md](docs/README-full.md#bahasa-indonesia).
