# Ballast

**A buyback is not a yield until you subtract the new supply.**

Ballast shows what holders of Solana protocol tokens really earn: the money a protocol pays its holders (buybacks, burns, revenue share) minus the value of the new tokens it releases over the same period. One number per token, from CoinGecko market data, DefiLlama holder revenue and reads from Solana.

Live: **https://ballast-yield.vercel.app**

![Ballast board, dark theme](docs/screenshots/desktop-dark.png)

## Why

Token buybacks hit a record in 2026, led by Hyperliquid and Pump.fun. Most dashboards divide those buybacks by market cap and call it a yield. They leave out the other half of the ledger: team and investor unlocks and emissions that keep adding supply.

On the data from 11 December 2026:

- **ORE** looks like it pays holders 104% a year ($39.8M of buybacks on a $38M market cap). It also mints new ORE worth $47.1M a year. What holders keep: **−19.2%**.
- **MET** looks like 6.5%. After new supply: **−8.6%**.
- **RAY** and **JUP** hold up: 7.6% headline becomes 7.2% net, 5.4% stays 5.4%.

## The metric

All figures are annualised from the last 90 days.

```
holder revenue   = buybacks + burns + revenue share over 90 days × 365/90   (DefiLlama dailyHoldersRevenue)
gross new supply = change in circulating supply + tokens burned out of holder revenue
dilution         = gross new supply × today's price × 365/90               (CoinGecko market cap ÷ price)
net yield        = (holder revenue − dilution) ÷ market cap
Ballast P/E      = market cap ÷ (holder revenue − dilution)
```

The burn add-back matters. ORE burns 90% of what it buys back, Render and Geodnet 100% (per DefiLlama's methodology). Without adding those tokens back, a burn would be counted twice: once as a payout and once as lower supply. A drop in supply that burns do not explain is never counted as a gain. Both rules have tests in [`tests/engine.test.mjs`](tests/engine.test.mjs).

Four verdicts:

| Verdict | Rule |
|---|---|
| Holds weight | net yield of 3% or more |
| Light load | net yield above 0% and below 3% |
| Cheap-looking trap | net yield at or below 0% while the headline yield is 1% or more |
| Adrift | little or nothing reaches holders and supply keeps growing |

## What you can do on the site

1. **Board.** 16 Solana protocol tokens ranked by net yield, with filters per verdict. Each row opens a sheet with 12 months of history, the FDV overhang, one-day supply jumps (unlock or data reclassification) and the onchain mint check.
2. **My wallet.** Connect Phantom, Solflare, Coinbase Wallet, Trust or Ledger, or paste any address. Ballast reads your SPL balances on Solana mainnet and shows which of your tokens hold weight and which are traps. Nothing is signed.
3. **Check a token.** Paste any Solana mint. Ballast finds the coin on CoinGecko's onchain API, pulls its history and runs the same math.
4. **Backtest.** A walk-forward test, published with its weak results (below).
5. **Verify.** Every published snapshot is stamped on Solana devnet. One click recomputes the hashes in your browser and compares them with the memo onchain.

The interface ships in English (default) and Bahasa Indonesia, both written by hand, plus 200+ machine-translated languages. Light and dark themes.

![Token detail sheet](docs/screenshots/detail.png)

## How CoinGecko API is used

CoinGecko is the core data source. The key stays on the server (Vercel Functions); the browser never sees it. Every number on the board starts from these endpoints:

| Endpoint | Used for |
|---|---|
| `GET /coins/markets` | price, market cap, FDV, circulating, total and max supply, 30-day and 1-year change, logos |
| `GET /coins/{id}/market_chart?interval=daily` | daily price and market cap for up to 730 days. Circulating supply is derived as market cap ÷ price, which gives the 90-day dilution, the 12-month history and the backtest |
| `GET /coins/{id}` | categories, homepage and the Solana mint address (`detail_platforms.solana`) |
| `GET /onchain/networks/solana/tokens/{mint}` | the "Check a token" feature: resolves any Solana mint to a CoinGecko coin id |

- `scripts/build-data.mjs` makes 33 calls to build the published snapshot and backtest.
- `api/snapshot.js` recomputes the board live from CoinGecko (cached at the edge for an hour, so a visitor never triggers more than one refresh per hour).
- `api/check.js` serves the mint lookup.

Market data is provided by [CoinGecko](https://www.coingecko.com/en/api). The attribution is in the site footer.

## How Solana is used

- **Mint checks on mainnet.** `getAccountInfo` (jsonParsed) on every tracked mint: onchain supply, mint authority and freeze authority. If the mint authority is still active, more tokens can be minted, and the sheet says so. Onchain supply is compared with CoinGecko's total supply; a large gap is flagged (for example Render, part of whose supply still lives on Ethereum).
- **Wallet reads on mainnet.** `getTokenAccountsByOwner` on both the Token Program and Token-2022 for the connected or pasted address. Read only.
- **Wallet connection.** Solana wallet adapter with Phantom, Solflare, Coinbase Wallet, Trust and Ledger, behind an animated picker that shows the real wallet logos.
- **Tamper evidence on devnet.** `scripts/attest.mjs` writes one Memo transaction per published snapshot containing the SHA-256 of `snapshot.json` and `backtest.json`. The site reads that transaction back with `getTransaction`, hashes the files it serves with Web Crypto and shows whether they match. Current stamp: [`26yj9oDF…XccY8q`](https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet), slot 531982810.

![Devnet stamp verified in the browser](docs/screenshots/devnet-stamp.png)

## The backtest, honestly

Every 30 days, tokens are ranked using only the data available that day, and their prices are tracked afterwards.

| Test | Periods | Mean gap | t-stat |
|---|---|---|---|
| Top third vs bottom third by net yield, 30-day hold | 20 | +0.2% | 0.05 |
| Same, ranked by headline yield | 20 | +2.8% | 0.69 |
| Positive vs non-positive net yield, 90-day hold, no overlap | 5 | +3.4% | 0.28 |
| Same, a new start every 30 days (overlapping windows inflate t) | 17 | +7.5% | 1.23 |
| Positive vs non-positive net yield, 30-day hold | 19 | +2.6% | 0.76 |

None of these is significant. Sixteen tokens and under two years of data cannot carry a trading strategy, and the site says so next to the chart. Ballast measures what holders are paid; it does not forecast prices.

## Limits

- Circulating supply follows CoinGecko. If CoinGecko updates a token's circulating supply late, dilution looks smaller than it is.
- Buybacks held in a treasury (not burned) count as holder revenue. If a data provider also removes that treasury from circulating supply, the buyback is credited twice for that token.
- Holder revenue covers what DefiLlama tracks. Four tokens on the board (KMNO, DRIFT, PRCL, CLOUD) have no recorded holder revenue and show zero.
- A one-day jump in supply can be an unlock or a reclassification by the data provider. Ballast flags jumps above 5% and does not guess which one it is.

## Run it locally

Requirements: Node 20 or newer, a CoinGecko Pro API key (Analyst plan or higher).

```bash
npm install
cp .env.example .env          # then put your key in COINGECKO_API_KEY
npm run data                  # pulls CoinGecko + DefiLlama + Solana, writes public/data/*.json
npm run attest                # optional: stamps the hashes on Solana devnet (needs a devnet keypair with a little SOL)
npm run dev                   # http://localhost:5173, the /api routes run inside the dev server
npm test                      # engine tests
npm run build                 # type check + production build
```

`npm run i18n` regenerates the machine translations into `public/i18n/` after the English dictionary changes.

### Environment

| Variable | Required | Purpose |
|---|---|---|
| `COINGECKO_API_KEY` | yes | CoinGecko Pro key, server side only |
| `SOLANA_RPC_URL` | no | mainnet RPC for mint and wallet reads (default: public endpoint) |
| `BALLAST_DEVNET_KEYPAIR` | no | path to the devnet keypair used by `npm run attest` (default `~/.config/solana/bersih-devnet.json`) |

## Project layout

```
api/            Vercel Functions: snapshot (live board), wallet (SPL balances), check (any mint)
lib/            engine.mjs (the math, no network), sources.mjs (CoinGecko, DefiLlama, Solana RPC),
                compute.mjs (one board row), universe.mjs (the 16 tokens and their burn shares)
scripts/        build-data.mjs, attest.mjs, translate.mjs, shot.py (screenshots + console check)
src/            React 19 + TypeScript front end, i18n dictionaries, wallet picker, theme toggle
tests/          node:test suite for the engine
public/data/    published snapshot, backtest, DefiLlama map and devnet stamp
docs/           screenshots
```

## Sources

- Boudoukh, Michaely, Richardson and Roberts (2007), *On the Importance of Measuring Payout Yield*, Journal of Finance 62(2): net payout yield (dividends plus buybacks minus issuance) explains returns better than dividend yield.
- Pontiff and Woodgate (2008), *Share Issuance and Cross-Sectional Returns*, Journal of Finance 63(2).
- CoinMarketCap Academy, *Crypto Token Buybacks Hit Record $638M, but Are They Working?*
- CryptoSlate, *Token buybacks spent $880M last year but prices stalled anyway*.
- Token Terminal metric definitions (*earnings* = revenue − token incentives), the closest existing measure; Ballast works from the holder side and subtracts all new circulating supply, not only incentives.

---

Data: [CoinGecko](https://www.coingecko.com/en/api) (market data), [DefiLlama](https://defillama.com) (holder revenue), Solana mainnet and devnet. Not financial advice.
