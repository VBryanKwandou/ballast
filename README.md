# Ballast

**A buyback is not a yield until you subtract the new supply.**

Ballast shows what holders of Solana protocol tokens really earn. It takes the money a protocol pays its token holders (buybacks, burns and revenue share) and subtracts the value of the new tokens the protocol releases over the same 90 days. The result is one number per token, the **net holder yield**, built from CoinGecko market data, DefiLlama holder revenue and direct reads from Solana.

| | |
|---|---|
| Live app | **https://ballast-yield.vercel.app** |
| Source code | https://github.com/bryankwandou/ballast |
| Demo video (2:19) | https://x.com/nayrbryanGaming/status/2132018546746253749 · [MP4 download](https://github.com/bryankwandou/ballast/releases/download/demo-video/ballast-walkthrough.mp4) |
| Data stamp on Solana devnet | [`26yj9oDF…XccY8q`](https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet), slot 531,982,810 |
| Data as of | 11 December 2026, 17:33 UTC (stamped snapshot). The live board refreshes from CoinGecko at most once an hour, and the devnet stamp does not cover the live numbers |
| Languages | English (default for visitors from the US), Bahasa Indonesia, and 247 machine translations: 249 in total, picked automatically from the visitor's country and browser |
| Tests | 22 automated tests, all passing (`npm test`) |

**Language / Bahasa:** this README is written in English first. A full Indonesian version follows it: [Baca dalam Bahasa Indonesia](#bahasa-indonesia).

![Ballast home screen in the dark theme: the ORE example, 104% headline yield turning into −19.2% after new supply](docs/screenshots/desktop-dark.png)

---

## Contents

1. [Ballast at a glance](#1-ballast-at-a-glance)
2. [The problem](#2-the-problem)
3. [What Ballast measures](#3-what-ballast-measures)
4. [A five-minute walkthrough](#4-a-five-minute-walkthrough)
5. [Every screen and control](#5-every-screen-and-control)
6. [The metric in full](#6-the-metric-in-full)
7. [Worked examples with real numbers](#7-worked-examples-with-real-numbers)
8. [Token profiles: all 16 tokens](#8-token-profiles-all-16-tokens)
9. [The full board, 11 December 2026](#9-the-full-board-11-december-2026)
10. [How CoinGecko API is used](#10-how-coingecko-api-is-used)
11. [How Solana is used](#11-how-solana-is-used)
12. [How DefiLlama is used](#12-how-defillama-is-used)
13. [Architecture](#13-architecture)
14. [API reference](#14-api-reference)
15. [Data files and their schema](#15-data-files-and-their-schema)
16. [The backtest, in full](#16-the-backtest-in-full)
17. [Languages: 249, chosen automatically](#17-languages-249-chosen-automatically)
18. [Themes, motion and accessibility](#18-themes-motion-and-accessibility)
19. [Privacy and security](#19-privacy-and-security)
20. [Run it locally](#20-run-it-locally)
21. [Rebuild the data and stamp it again](#21-rebuild-the-data-and-stamp-it-again)
22. [Deploy your own copy](#22-deploy-your-own-copy)
23. [Tests and quality checks](#23-tests-and-quality-checks)
24. [Troubleshooting](#24-troubleshooting)
25. [Frequently asked questions](#25-frequently-asked-questions)
26. [Limits and known issues](#26-limits-and-known-issues)
27. [Glossary](#27-glossary)
28. [Project layout, file by file](#28-project-layout-file-by-file)
29. [Changelog](#29-changelog)
30. [Sources](#30-sources)
31. [Attribution and disclaimer](#31-attribution-and-disclaimer)

---

## 1. Ballast at a glance

**Who it is for.** Anyone who holds, or is about to buy, a Solana protocol token because "the protocol buys back its own token". That includes retail holders reading a buyback headline, writers and analysts who quote yields, and DAO members who vote on token emissions.

**What it answers.** One question: after the protocol pays holders and after it hands out new tokens, do holders come out ahead? A positive net yield means payouts beat new supply. A negative net yield means new supply costs holders more than they are paid.

**What it does, in one sentence per feature.**

| Feature | What you do | What you get |
|---|---|---|
| Hero example | Open the site | One token's payout, new supply and net result side by side, with a picker for all 16 tokens |
| The board | Scroll to "The board" | 16 Solana protocol tokens ranked by net yield, with sort and verdict filters |
| Detail sheet | Click any row | 12 months of history, supply facts, the onchain mint check and source links |
| My wallet | Connect Phantom, Solflare, Coinbase Wallet, Trust or Ledger, or paste any address | Your tracked holdings read from Solana mainnet, each with its verdict, plus the value-weighted net yield of the whole bag |
| Check a token | Paste any Solana mint address | The same math for a token that is not on the board, using CoinGecko's onchain token lookup |
| Backtest | Scroll to "Backtest" | A walk-forward test published with its weak results and the caveats next to it |
| Verify | Press "Verify now" | Your browser hashes the data files and compares them with the memo stored on Solana devnet |

**Status.**

| Item | State |
|---|---|
| Live site | https://ballast-yield.vercel.app, served by Vercel (static front end plus four serverless routes) |
| Data | Stamped snapshot of 11 December 2026 17:33 UTC; live recomputation from CoinGecko, cached at the edge for an hour |
| Solana | Mainnet reads (mint accounts, wallet token accounts); devnet memo stamp of the published data |
| Signing | None. Ballast never asks a visitor to sign or send a transaction |
| Tests | 22 of 22 pass: 12 for the engine, 5 for the language choice, 3 for the data fetcher, 2 for the wallet route |
| Languages | 249 (2 checked by hand, 247 machine translated) |
| Themes | Dark (default) and light, remembered per browser |

---

## 2. The problem

### 2.1 Buybacks are back, and they are sold as yield

Token buybacks became the main way crypto protocols return money to holders in 2025 and 2026. Reports based on Allium data counted a record of about $638M in token buybacks in 2026, close to 90% of it from Hyperliquid and Pump.fun (CoinMarketCap Academy; crypto.news), and CryptoSlate counted $880M spent on buybacks over a year while prices stalled (see [Sources](#30-sources)). Dashboards and posts then divide the yearly buyback by the market cap and call it a yield: "this token yields 33%".

### 2.2 Half of the ledger is missing

A holder's share of a protocol does not only grow when the protocol buys tokens back. It also shrinks every time new tokens enter circulation: team and investor unlocks, ecosystem grants, liquidity mining, staking emissions. If a protocol buys back $10M of its token in a year and releases $30M of new tokens in the same year, holders are $20M worse off, not $10M better off.

Stock markets learned this decades ago. Boudoukh, Michaely, Richardson and Roberts (2007) showed that **net payout yield** (dividends plus buybacks minus new share issuance) explains stock returns much better than dividend yield alone. Pontiff and Woodgate (2008) found that companies issuing many new shares go on to earn lower returns. Ballast applies the same accounting to Solana tokens.

### 2.3 What the missing half looks like on Solana

On the data of 11 December 2026 (all numbers annualised from the last 90 days):

- **ORE** looks like it pays holders **104.2%** a year: $39.8M of buybacks against a $38.2M market cap. Over the same 90 days ORE's circulating supply grew 7.9%, and ORE burns 90% of what it buys back. Counting every token minted, new supply is worth **$47.1M** a year at today's price. What holders keep: **−19.2%**.
- **Pump.fun (PUMP)** pays holders $267.5M a year, a **33.0%** headline yield. New PUMP worth $642.4M a year entered circulation. Net: **−46.3%**. Most of that new supply arrived on two single days, which may be unlocks or may be changes in how supply is counted; [section 7.6](#76-how-much-of-each-result-rests-on-one-day-steps) shows every result with and without such days.
- **Meteora (MET)** shows **6.5%**. After new supply: **−8.6%**.
- **Raydium (RAY)** and **Jupiter (JUP)** hold up: 7.6% becomes 7.2%, and 5.4% stays 5.4%.

Across the 16 tokens on the board, protocols paid holders **$402.7M** a year while releasing **$1,213.1M** a year of new supply. Ten of the sixteen tokens have a negative net yield.

### 2.4 Why existing tools do not answer it

| Tool type | What it shows | What is missing |
|---|---|---|
| Price and market cap sites | Price, market cap, supply today | No link between payouts and new supply |
| Revenue dashboards | Fees, revenue, holder revenue | New supply is not subtracted |
| Unlock calendars | Future unlock dates and sizes | No comparison with what holders are paid |
| "Earnings" metrics (revenue minus incentives) | Protocol-side profit | Only counts incentives the protocol reports, not all new circulating supply |

Ballast joins the two halves from the holder's side and puts the result next to the headline number, so the gap is visible at a glance.

---

## 3. What Ballast measures

For each token, over the last 90 days, annualised:

| Number | Plain meaning | Source |
|---|---|---|
| **Paid to holders / yr** | Money the protocol sent to its token holders: buybacks, burns and revenue share | DefiLlama `dailyHoldersRevenue` |
| **New supply / yr** | Value of the new tokens that entered circulation, at today's price | CoinGecko market cap ÷ price, today against 90 days ago |
| **Headline yield** | Paid to holders ÷ market cap: the number most posts quote | Both of the above |
| **Net yield** | (Paid to holders − new supply) ÷ market cap: what holders keep | Both of the above |
| **P/E: headline → Ballast** | Market cap ÷ paid to holders, then market cap ÷ (paid − new supply). The second one is empty when nothing is left | Both of the above |
| **Verdict** | One of four plain labels | Net yield and headline yield |

The four verdicts:

| Verdict | Rule | Meaning |
|---|---|---|
| **Holds weight** | net yield ≥ 3% | Payouts beat new supply by 3% of market cap or more per year |
| **Light load** | 0% < net yield < 3% | Payouts beat new supply, but by less than 3% a year |
| **Cheap-looking trap** | net yield ≤ 0% and headline yield ≥ 1% | The protocol pays holders, so the token looks cheap, but new supply costs them more than they receive |
| **Adrift** | everything else | Little or no money reaches holders, and new supply keeps arriving |

The name comes from shipping: ballast is the weight that keeps a ship upright. A token whose payouts outweigh its new supply "holds weight"; one whose new supply outweighs its payouts is "adrift".

---

## 4. A five-minute walkthrough

This is the path a first-time visitor or reviewer can follow. The numbers below come from the stamped snapshot of 11 December 2026; the live board may differ slightly because it refreshes from CoinGecko every hour.

**Minute 0: open the site.** Go to https://ballast-yield.vercel.app. The page opens in the language of your country (English from the United States, French from France, Arabic from Saudi Arabia, and so on). You can change it any time with the language button in the header.

**Minute 0–1: the hero.** The right side shows one token as a ship's hull. On the first visit it is **ORE**, the "cheap-looking trap" that pays holders the most among tokens whose supply did not jump in a single day. The line under it reads: *"ORE looks like it yields 104.2%. After new supply, holders got −19.2%."* Three figures sit below it: **$39.8M** paid to holders per year, **−$47.1M** of new supply per year, and **−$7.3M** that holders really earned. Click any of the 16 token buttons under the hull to swap the example; the hull tilts and sinks or floats with the token's net yield.

**Minute 1–2: the board.** Press "See the board". The table ranks 16 Solana protocol tokens by net yield, best first: RAY (+7.2%), JUP (+5.4%), ORCA (+4.8%), MPLX (+4.4%), PYTH (+2.1%) at the top; GEOD (−156.8%), PUMP (−46.3%) and KMNO (−44.6%) at the bottom. Click a column header to sort by it; click it again to reverse the order. Use the filter buttons above the table to show only one verdict: "Holds weight 4", "Light load 1", "Cheap-looking trap 5", "Adrift 6". The note at the right of the filters says "Live from CoinGecko" when the hourly live data loaded, or "Saved snapshot" when the page is showing the stamped file.

**Minute 2–3: one token in depth.** Click the **MET** row. A sheet slides in from the side with: the verdict and its plain explanation, the four key numbers, a sentence such as *"New supply eats 231.7% of what holders are paid"*, a 12-month bar chart (green bars for payouts, red bars for new supply, each month annualised from its own 90 days), circulating supply 90 days ago and now, the share still locked (FDV over market cap), and the onchain check: mint authority revoked or active, and onchain supply compared with CoinGecko's total supply. Links at the bottom open the token on CoinGecko, DefiLlama and Solana Explorer. Press Escape, click outside, or press × to close.

**Minute 3–4: your own wallet.** Scroll to "What does your bag really earn?". Either press "Connect wallet" in the header and pick your wallet (Ballast only reads; it never asks you to sign), or paste any Solana address into the box and press "Read balances". Ballast reads the address's token accounts on Solana mainnet, keeps the tokens it tracks and shows each with its value, net yield and verdict, plus two totals: tracked value and blended net yield. For the public address `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` it finds nine tracked tokens worth about $103.7M at snapshot prices, with a blended net yield of −20.1%: about −$20.8M a year after dilution.

**Minute 4: a token that is not on the board.** In "Check any Solana token", paste a mint, for example Wormhole's `85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ`, and press "Check". Ballast asks CoinGecko which coin that mint belongs to, pulls its market data and history, looks for holder revenue on DefiLlama, reads the mint on Solana mainnet and runs the same math. For W the answer was: no holder revenue on DefiLlama, circulating supply up 7.5% in 90 days, new supply worth $13.9M a year, net yield −28.3%, verdict "Adrift", mint authority revoked.

**Minute 4–5: the backtest and the proof.** "Does it matter? The honest backtest" shows how tokens with positive net yield did over the following 90 days against the rest: +1.8% against −5.8% on average, a gap of 7.5 points, ahead at 59% of start dates. The box under it explains why that is only a hint (overlapping windows, t = 1.23, only 16 tokens). At the bottom, in "Method", press **Verify now**. Your browser downloads the published data files, hashes them with SHA-256, reads the memo transaction from Solana devnet and compares. The expected result: *"Match. The memo stored on devnet at slot 531982810 holds the same hashes as the files this page just loaded."*

![The board in the light theme with verdict filters](docs/screenshots/desktop-light.png)

---

## 5. Every screen and control

Ballast is a single page with six sections and a header that stays at the top. This chapter lists every element, what it shows and how it behaves.

### 5.1 Header

| Element | What it does |
|---|---|
| **Ballast logo** | Scrolls back to the top. The mark is a small hull with a load line |
| **Section links** | Board, My wallet, Check a token, Backtest, Method. Each jumps to its section |
| **Language button** | Shows the current language code (for example `EN`). Opens the language list (5.2) |
| **Theme switch** | Dark or light. The new theme spreads out from the switch as a circle in browsers that support View Transitions; elsewhere it fades in 260 ms. Remembered in the browser (`ballast.theme`) |
| **Connect wallet** | Opens the wallet picker (5.3). After connecting, it turns into a chip with the wallet's own logo and the shortened address |
| **Skip to content** | Hidden until focused with the keyboard; jumps past the header to the main content |

### 5.2 Language list

- Opens under the language button as a small panel with a search box: "Search 200+ languages".
- Two groups: **Checked by hand** (English, Bahasa Indonesia) and **Machine translated** (247 more).
- Each entry shows the language name in its own script (for example *Français*, *العربية*, *日本語*), with the English name as fallback when the browser cannot name it.
- Search matches the native name, the English name or the exact code (`fr`, `zh-TW`, `pt-PT`).
- Keyboard: ↓ and ↑ move through the list, Enter picks, Escape closes.
- Picking a language saves it in the browser (`ballast.lang`). That pick wins over automatic detection on every later visit.
- Right-to-left languages (Arabic, Hebrew, Persian, Urdu, Pashto, Sindhi, Uyghur, Yiddish, Dhivehi, Sorani Kurdish, Baluchi, Kashmiri, Dari) switch the page direction to right-to-left.
- A machine-translated language shows the note: "Machine translation. Numbers, token names and formulas stay in their original form."

### 5.3 Wallet picker and connection animation

- Title "Connect a wallet" and the promise in plain words: *"Read-only. Ballast reads your token balances and never asks you to sign a transaction."*
- Wallets found in the browser come first with a **Detected** tag. Wallets that are not installed follow with an **Install** tag; choosing one opens its install page in a new tab.
- The five official adapters (Phantom, Solflare, Coinbase Wallet, Trust, Ledger) always appear, with each wallet's real logo. Any other wallet that supports the Wallet Standard (for example Backpack, Jupiter or OKX) appears by itself when installed.
- If no wallet is installed, the picker says so and suggests pasting an address in the wallet section instead.
- After choosing a wallet, the picker switches to a connection view: the wallet's logo in the middle, a ring that pulses and a small dot that circles it while the line *"Approve the connection in Phantom…"* waits for the wallet. When the wallet approves, the ring settles, a check mark draws itself and the title changes to "Connected".
- Once connected, the header shows a chip with the wallet logo and a shortened address. The chip opens a small menu: **Copy address** (shows "Copied" for 1.4 s) and **Disconnect**. Escape or a click outside closes the menu.
- The footer of the picker says: *"Balances are read from Solana mainnet. Nothing is signed or sent."*
- The connection uses the Solana wallet adapter with `autoConnect`, so a wallet that was connected before reconnects on the next visit without a new prompt.

### 5.4 Hero

| Element | What it shows |
|---|---|
| Kicker | "Solana token analytics" |
| Headline | "A buyback is not a yield / until you subtract the new supply." |
| Lead paragraph | One paragraph that explains payouts against new supply for the number of tokens on the board |
| Buttons | **See the board** (jumps to the board) and **Check my wallet** (jumps to the wallet section) |
| Data date | "Data as of 11 Dec 2026, 17:33 UTC" in the visitor's date format |
| Hull | A ship drawn in SVG. An upward green arrow above the deck grows with holder revenue (log scale). A weight hangs under the keel and grows with new supply (log scale). The whole ship sinks below or rises above the waterline with the net yield, and tilts when the net yield is negative. A load-line scale on the left marks +25%, 0, −25% and −50%. A Plimsoll mark sits on the hull. The ship bobs gently unless the visitor prefers reduced motion |
| Hook line | "ORE looks like it yields 104.2%. After new supply, holders got −19.2%." Announced to screen readers when it changes |
| Three figures | Paid to holders per year (green), new supply per year at today's price (red, with a minus sign), and what holders really earned (green if positive, red if negative) |
| Token picker | One button per token with its logo, colored by verdict. The pressed button is the token shown |
| Verdict tag | The verdict of the token shown, with a small hull icon |

**Which token is shown first.** The page picks the "cheap-looking trap" that pays holders the most, preferring one whose circulating supply did not jump more than 5% in a single day. On the stamped data that is ORE ($39.8M a year paid to holders). PUMP pays more, but its supply jumped 36.7% on 20 November 2026, and a one-day jump can be a data reclassification rather than a real release, which would make a poor first example.

### 5.5 The board

**Tools above the table.**

- Filter buttons: **All 16**, **Holds weight 4**, **Light load 1**, **Cheap-looking trap 5**, **Adrift 6** (counts on the stamped data). Only one filter is active at a time; the active one is marked as pressed for screen readers.
- Source note: "Live from CoinGecko" when `/api/snapshot` answered, otherwise "Saved snapshot".

**Columns.**

| Column | Content | Sortable |
|---|---|---|
| Token | Logo, symbol and name; the whole cell is a button that opens the detail sheet | No |
| Market cap | Current market cap from CoinGecko `/coins/markets`, compact format ($308.5M) | Yes |
| Paid to holders / yr | Holder revenue, annualised from 90 days. Shows "none" when zero | Yes |
| New supply / yr | Dilution, annualised from 90 days at today's price. Shows "none" when zero | Yes |
| Headline yield | Holder revenue ÷ market cap | Yes |
| Net yield | (Holder revenue − new supply) ÷ market cap, with a sign and a small bar. The bar's width is the absolute net yield × 200, capped at 100%, so +7.2% fills 14.5% of the bar and anything beyond ±50% fills it | Yes (default, highest first) |
| P/E: headline to real | Headline P/E → Ballast P/E. The Ballast P/E is "–" ("no real earnings") when nothing is left after new supply | No |
| Verdict | Verdict tag; hovering shows the plain explanation | No |

**Sorting.** Click a sortable header to sort by it, highest first. Click the same header again to switch to lowest first. The arrow (↓ or ↑) shows the current direction and the header carries `aria-sort` for screen readers. Rows fade in one after another (35 ms apart).

**Row click.** Clicking anywhere on a row, or pressing Enter on the token button, opens the detail sheet.

### 5.6 Detail sheet

The sheet slides in over the page and locks page scrolling while it is open.

| Part | Content |
|---|---|
| Header | Logo, name and symbol, current price (4 significant digits) and 30-day price change |
| Verdict | Tag plus one sentence explaining it |
| Four figures | Paid to holders / yr, New supply / yr, Net yield, P/E headline → Ballast |
| Note | One of three sentences: "New supply eats X of what holders are paid." / "No new supply in the last 90 days." / "No holder revenue recorded by DefiLlama." |
| 12-month chart | 13 points, one every 30 days back from today. Each point has a green bar (holder revenue) and a red bar (new supply), each annualised from that point's own 90 days and scaled to the largest bar. Hovering a column shows the month and both values |
| Supply facts | Circulating supply 90 days ago → now, with the change in percent |
| Burn (if any) | For ORE, RENDER and GEOD: the share of holder revenue spent on tokens that are burned, its value per year, and a note that those tokens are added back into new supply |
| Supply jump warning | When the largest one-day rise in circulating supply inside the 90 days is above 5%: "Largest one-day supply jump: +X on date. A step like this is usually a vesting release, sometimes a data reclassification." |
| Still locked | FDV ÷ market cap − 1: how much bigger the token's value would be if every token existed today |
| Onchain check | Mint authority (active: more tokens can be minted; revoked: supply is capped onchain) and onchain supply on Solana, with the gap to CoinGecko's total supply when it is more than 1% |
| Sources | Links to the token on CoinGecko, its holder revenue on DefiLlama, and its mint on Solana Explorer |

Closing: the × button, the Escape key, or a click on the dark area outside. Focus moves into the sheet when it opens and returns to the element that opened it when it closes.

### 5.7 My wallet

| State | What the visitor sees |
|---|---|
| Idle | Title "What does your bag really earn?", one sentence of explanation, an address box and a **Read balances** button |
| Connected wallet | The address box fills itself with the connected address and the balances load at once |
| Loading | The button says "Reading Solana mainnet…" and is disabled |
| Invalid address | "That does not look like a Solana address." The check is local: base58, 32 to 44 characters |
| Error | "Could not read this wallet. Try again in a moment." (for example when the public RPC is rate limiting) |
| No tracked tokens | "None of the 16 tracked tokens are in this wallet." |
| Result | Two totals and one row per tracked token, largest value first |

The two totals:

- **Tracked value**: the sum of amount × current price over the tracked tokens.
- **Blended net yield**: the value-weighted average of the tokens' net yields. Under it, *"About $X a year after dilution"* turns that into dollars for the whole bag. A note explains: "Weighted by value. Positive means payouts outrun new supply."

Each row shows the token logo, symbol, amount and value, the net yield and the verdict, and opens the same detail sheet as the board.

### 5.8 Check a token

| State | What the visitor sees |
|---|---|
| Idle | Title "Check any Solana token", an explanation, a mint box, a **Check** button and example buttons for the first four board tokens that have a mint (RAY, JUP, ORCA, MPLX on the stamped data) |
| Loading | "Asking CoinGecko…" |
| Not listed | "CoinGecko has no listed coin for this mint yet, so there is no market cap or supply history to measure." |
| Result | A card with logo, name, symbol and market cap, the verdict, four figures (paid, new supply, headline, net), a note when DefiLlama has no holder revenue for that protocol ("Treated as zero."), and the mint authority read from Solana mainnet |

### 5.9 Backtest

- Title "Does it matter? The honest backtest" and one paragraph on how the test works.
- Three large figures for the 90-day split test: average move of the **positive net yield** group, average move of the **zero or negative** group, and the **gap**.
- A line with the number of start dates and the share of start dates where the positive group was ahead.
- A bar chart with one bar per start date: the positive group minus the negative group over the next 90 days, green above the axis and red below. Hovering shows the date and the gap.
- A box titled "Read this before trusting it" with three numbered caveats, filled from the data: the overlapping windows and the t-statistic, the small sample, and the result of ranking by net yield (top third against bottom third), which shows no reliable edge.

Chapter [16](#16-the-backtest-in-full) has every period of every test.

### 5.10 Method and proof

- The formula in one line: `Net yield = (holder revenue − gross new supply × price) ÷ market cap`.
- Four numbered steps: holder revenue, new supply (with the burn add-back), real P/E, and the onchain check.
- Three limits in plain words.
- **Proof card**: "Every published snapshot is stamped on Solana". It lists the board file hash, the backtest file hash and the signer (each shortened, full value on hover), a **Verify now** button and an **Open the transaction** link to Solana Explorer (devnet). Results: "Match …", "No match. The files served here differ from what was stamped on devnet." or "Could not reach Solana devnet. Try again in a moment."

### 5.11 Footer

- "Market data by CoinGecko" with the CoinGecko logo, linked to the CoinGecko API page.
- "Holder revenue by DefiLlama. Onchain reads from Solana mainnet."
- "Not financial advice. Ballast describes the past; it does not predict prices."
- A link to the source code.

### 5.12 Mobile

| Width | What changes |
|---|---|
| Any width | The board table scrolls sideways inside its own frame instead of squeezing columns. The detail sheet is at most 520 px wide and takes the full width on narrower screens. In right-to-left languages the sheet slides in from the left |
| Under 1,060 px | The hero text and the hull stack vertically. The section links in the header are hidden (the page scrolls naturally). The backtest, wallet and method blocks become one column |
| Under 640 px | The header gets tighter and shows only the logo mark. The three hero figures stack. The address and mint boxes put their button under the input. Fact lists in the detail sheet stack label over value |

All controls stay reachable with touch and keyboard. A full-page phone screenshot is in `docs/screenshots/mobile-dark.png`.

![Detail sheet for one token: 12-month chart, supply facts and the onchain check](docs/screenshots/detail.png)

---

## 6. The metric in full

### 6.1 Inputs

For every token Ballast needs four series and one constant:

| Input | Where it comes from | Granularity |
|---|---|---|
| Price in USD | CoinGecko `/coins/{id}/market_chart` (`prices`) | One point a day, plus the latest point |
| Market cap in USD | Same call (`market_caps`) | One point a day, plus the latest point |
| Holder revenue in USD | DefiLlama `/summary/fees/{slug}?dataType=dailyHoldersRevenue` | One value per day |
| Circulating supply | Derived: market cap ÷ price at the same time | One point a day |
| Burn share | `lib/universe.mjs` (0 unless set) | One constant per token |

The build script asks for 730 days of chart history (`days=730`); the live route asks for 500 days, which still covers the 12-month history plus the 90-day window in front of it.

### 6.2 The window

Every number is measured over a trailing window of **90 days** (`WINDOW_DAYS = 90`) ending at the evaluation time `t`. The window starts at `t0 = t − 90 days`. Flows inside the window are annualised by multiplying with **365/90 ≈ 4.0556**.

Why 90 days: one month is too noisy for holder revenue (a single large buyback day swings it), and one year reacts too slowly to a new buyback programme or a new unlock schedule. A quarter is also the period most protocols report on.

### 6.3 The formulas, exactly as the code runs them

```text
k               = 365 / 90
price           = last CoinGecko price at or before t
mcap            = last CoinGecko market cap at or before t
s1              = mcap(t)  / price(t)          circulating supply now
s0              = mcap(t0) / price(t0)         circulating supply 90 days ago

holderRevenue   = (sum of daily holder revenue with t0 < day ≤ t) × k
burned          = burnShare × holderRevenue
netChange       = (s1 − s0) × price × k
dilution        = max(0, netChange + burned)   gross new supply, valued at today's price, per year
net             = holderRevenue − dilution

headlineYield   = holderRevenue / mcap
netYield        = net / mcap
headlinePE      = mcap / holderRevenue         empty when holderRevenue = 0
ballastPE       = mcap / net                   empty when net ≤ 0
eaten           = dilution / holderRevenue     empty when holderRevenue = 0
```

All of this lives in `metricsAt()` in `lib/engine.mjs`, a pure function with no network access. The build script, the three data routes and the tests all call the same function, so the board, the wallet view, the token check and the backtest cannot disagree about the math.

### 6.4 Why new supply is valued at today's price

A holder who wants to know what new supply cost them asks: "how much of the protocol does the new supply own, in today's money?" Market cap is measured at today's price, so new supply is measured at today's price too. Valuing each new token at the price of the day it was released would mix the timing of unlocks with the market's mood on that day, and would make a token look better simply because its price fell.

### 6.5 Why burned buybacks are added back

Suppose a protocol spends $10M on buybacks and burns everything it buys:

- holder revenue shows **+$10M**;
- circulating supply also falls by $10M worth of tokens, so the net change in supply already contains **−$10M**.

If Ballast subtracted the net change as it stands, the same $10M would count twice: once as a payout and once as "negative new supply". Adding the burned amount back gives the **gross** new supply: what the protocol released before its own burns. The payout is then counted exactly once.

Three tokens burn what they buy, and `lib/universe.mjs` records the share:

| Token | Burn share | Reason |
|---|---:|---|
| ORE | 90% | 90% of the ORE bought back is buried; 10% goes to stakers |
| RENDER | 100% | Burn-mint equilibrium: job fees burn RENDER |
| GEOD | 100% | Bought back and sent to the burn address |

Every other token has a burn share of 0: its buybacks are held in a treasury or paid out, so they do not reduce supply.

### 6.6 Why falling supply is not a gain

`dilution = max(0, netChange + burned)`. When circulating supply falls by more than the burns explain, Ballast records zero new supply, not negative new supply. A fall like that usually comes from data, not from holders being paid: CoinGecko reclassifying tokens as locked, a treasury moving tokens out of the circulating count, or a bridge contract being excluded. Counting it as a payout would let a bookkeeping change create a yield. Sanctum (CLOUD) is the live example: its circulating supply fell 19.92% in the window, which would have produced a "yield" of about 100% of market cap if it were counted.

### 6.7 Why circulating supply comes from market cap ÷ price

CoinGecko publishes a daily market cap and a daily price for every coin. Dividing one by the other gives the circulating supply CoinGecko used that day, for every day in the history, with one call per coin. The same series feeds the 12-month history and the backtest, so supply, price and market cap always come from one consistent source. The current `circulating_supply` field from `/coins/markets` is shown in the detail sheet; the math uses the chart.

### 6.8 Two market caps

The board's "Market cap" column shows `market_cap` from `/coins/markets`, which CoinGecko refreshes every minute or so. The yields divide by the market cap from `market_chart` at the evaluation time, because that is the point whose price and supply the rest of the arithmetic uses. The two differ by less than 0.4% on every token in the stamped snapshot (RAY: $308.47M on the board, $308.80M in the math). Chapter 8 shows both for each token.

### 6.9 The verdicts and their thresholds

```text
netYield ≥ 3%                              → ballast   "Holds weight"
0 < netYield < 3%                          → light     "Light load"
netYield ≤ 0 and headlineYield ≥ 1%        → trap      "Cheap-looking trap"
everything else                            → adrift    "Adrift"
no metrics (missing price or short history) → unknown  "Not enough data"
```

The 3% line separates "payouts clearly beat new supply" from "payouts barely beat it". The 1% line separates a protocol that pays holders something noticeable (and therefore looks cheap on a headline P/E) from one that pays almost nothing. Both are round numbers chosen for readability; they are labels for reading the table, not buy or sell signals.

### 6.10 Edge cases the code handles

| Case | What happens |
|---|---|
| Price or market cap missing at `t` or `t0` | `metricsAt()` returns null, the verdict is "Not enough data" and the row sorts to the bottom |
| Holder revenue history starts after `t0 + 1 day` | Null as well: a window that is only partly covered would understate payouts |
| Holder revenue is zero | Headline yield 0%, P/E empty; any new supply makes the net yield negative |
| Supply flat or falling, no burns | Dilution 0, net yield = headline yield |
| Net ≤ 0 | Ballast P/E is empty ("no real earnings") |
| A coin CoinGecko lists on several chains | Supply is CoinGecko's circulating supply across all chains; the onchain check compares the Solana mint with CoinGecko's total and shows the gap |

### 6.11 What the metric leaves out on purpose

- **Future unlocks.** Only supply that already entered circulation is counted. What is still locked shows separately as FDV ÷ market cap − 1 in the detail sheet.
- **Price moves.** Net yield is a cash-flow measure, not a return forecast.
- **Treasury assets.** Tokens or stablecoins a protocol holds are not added to holder value.
- **Fees paid in the token itself.** DefiLlama converts holder revenue to USD on the day; Ballast uses that USD figure.
- **Staking rewards paid in new tokens.** They are new supply. When CoinGecko counts them as circulating, they show up in dilution, which is correct from the point of view of a holder who does not stake.

### 6.12 Derived numbers used elsewhere

- **Blended net yield of a wallet** = Σ (value of token *i* × net yield of token *i*) ÷ Σ value of token *i*, over the tracked tokens in the wallet. "About $X a year after dilution" = blended net yield × tracked value.
- **Largest one-day supply jump** (`maxSupplyJump()`): the biggest day-over-day rise in implied circulating supply inside the window. The detail sheet warns when it is above 5%.
- **Still locked** = FDV ÷ market cap − 1, from `/coins/markets`.

---

## 7. Worked examples with real numbers

All figures come from the stamped snapshot (`public/data/snapshot.json`, 11 December 2026 17:33:21 UTC). The window runs from 12 September 2026 17:33 UTC to the build time.

### 7.1 ORE: 104.2% headline, −19.2% net

| Step | Arithmetic | Result |
|---|---|---:|
| Holder revenue in the window | sum of daily `dailyHoldersRevenue` | $9.81M |
| Paid to holders per year | $9.81M × 365/90 | $39.80M |
| Circulating supply | 490.5K → 529.2K ORE | +38.6K ORE (+7.87%) |
| Net change, valued | 38.6K × $72.157 = $2.79M per 90 days, × 365/90 | $11.30M a year |
| Burned (90% of holder revenue) | 0.9 × $39.80M | $35.82M a year |
| New supply (gross) | $11.30M + $35.82M | $47.12M a year |
| Net to holders | $39.80M − $47.12M | −$7.32M a year |
| Market cap | 529.2K × $72.157 | $38.18M |
| Headline yield | $39.80M ÷ $38.18M | 104.24% |
| Net yield | −$7.32M ÷ $38.18M | **−19.17%** |
| P/E | $38.18M ÷ $39.80M, then nothing left | 0.96× → – |

What it means: ORE spends more than its whole market cap per year on buybacks, and 90% of what it buys is burned. Yet circulating supply still grew 7.87% in 90 days after those burns, because new ORE keeps being issued (its mint authority is active). Holders are paid $39.8M a year and diluted by $47.1M a year. Over the last twelve months the net yield was positive at only one of eleven monthly points (+2.4% on 14 February 2026) while the headline yield never fell below 54.7%:

| Point (00:00 UTC) | Price | Market cap | Paid to holders / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2026-02-14 | $75.1791 | $32.22M | $52.92M | $52.15M | 164.3% | +2.4% |
| 2026-03-16 | $57.8365 | $25.45M | $39.09M | $41.00M | 153.6% | −7.5% |
| 2026-04-15 | $47.5279 | $21.37M | $29.22M | $31.65M | 136.7% | −11.4% |
| 2026-05-15 | $75.1387 | $34.44M | $25.05M | $31.60M | 72.7% | −19.0% |
| 2026-06-14 | $71.9435 | $33.62M | $29.79M | $34.74M | 88.6% | −14.7% |
| 2026-07-14 | $82.1091 | $39.10M | $35.33M | $40.62M | 90.4% | −13.5% |
| 2026-08-13 | $65.5315 | $31.49M | $36.11M | $38.39M | 114.7% | −7.3% |
| 2026-09-12 | $78.1293 | $38.33M | $32.43M | $36.57M | 84.6% | −10.8% |
| 2026-10-12 | $119.8913 | $60.60M | $33.13M | $44.02M | 54.7% | −18.0% |
| 2026-11-11 | $100.8092 | $52.54M | $40.16M | $52.80M | 76.4% | −24.1% |
| 2026-12-11 | $68.7886 | $36.38M | $39.80M | $46.50M | 109.4% | −18.4% |

ORE's result does not depend on any single day: no day in the window moved its circulating supply by more than 5% (section 7.6).

### 7.2 Raydium (RAY): a buyback that survives

| Step | Arithmetic | Result |
|---|---|---:|
| Paid to holders per year | $5.77M × 365/90 | $23.40M |
| Circulating supply | 269.74M → 269.96M RAY | +224.8K (+0.08%) |
| New supply per year | 224.8K × $1.1438 × 365/90 | $1.04M |
| Net to holders | $23.40M − $1.04M | $22.36M |
| Headline → net yield | ÷ $308.80M | 7.58% → **7.24%** |
| P/E | headline → Ballast | 13.2× → 13.8× |

New supply eats 4.5% of what RAY holders are paid. The mint authority is revoked and the onchain supply (555.00M) matches CoinGecko's total supply. RAY had a positive net yield at all 13 monthly points of the last year, between +2.4% and +11.2%:

| Point (00:00 UTC) | Price | Market cap | Paid to holders / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.9606 | $258.03M | $27.34M | $1.23M | 10.6% | +10.1% |
| 2026-01-15 | $1.2311 | $330.67M | $22.95M | $2.44M | 6.9% | +6.2% |
| 2026-02-14 | $0.6208 | $166.94M | $21.13M | $2.38M | 12.7% | +11.2% |
| 2026-03-16 | $0.6294 | $169.11M | $18.65M | $230.9K | 11.0% | +10.9% |
| 2026-04-15 | $0.6463 | $173.65M | $14.91M | $264.0K | 8.6% | +8.4% |
| 2026-05-15 | $0.7923 | $213.09M | $11.88M | $230.3K | 5.6% | +5.5% |
| 2026-06-14 | $0.6135 | $165.11M | $9.32M | $1.00M | 5.6% | +5.0% |
| 2026-07-14 | $0.6651 | $179.12M | $8.08M | $1.66M | 4.5% | +3.6% |
| 2026-08-13 | $0.6340 | $170.86M | $7.05M | $1.40M | 4.1% | +3.3% |
| 2026-09-12 | $1.6688 | $450.14M | $15.01M | $4.30M | 3.3% | +2.4% |
| 2026-10-12 | $2.4103 | $650.46M | $27.35M | $5.37M | 4.2% | +3.4% |
| 2026-11-11 | $1.6253 | $438.77M | $29.95M | $2.96M | 6.8% | +6.1% |
| 2026-12-11 | $1.1529 | $311.24M | $23.40M | $1.05M | 7.5% | +7.2% |

### 7.3 Meteora (MET): 6.5% that becomes −8.6%

| Step | Arithmetic | Result |
|---|---|---:|
| Paid to holders per year | $1.54M × 365/90 | $6.24M |
| Circulating supply | 550.90M → 572.25M MET | +21.35M (+3.87%) |
| New supply per year | 21.35M × $0.16697 = $3.56M per 90 days, × 365/90 | $14.45M |
| Net to holders | $6.24M − $14.45M | −$8.22M |
| Headline → net yield | ÷ $95.55M | 6.53% → **−8.60%** |

On a headline P/E of 15.3×, MET looks like a value token. New supply eats 231.7% of what holders receive, so the verdict is "Cheap-looking trap". The supply growth was spread out: no single day raised it by more than 0.87%.

### 7.4 Pump.fun (PUMP): the largest payer, and a caveat

| Step | Arithmetic | Result |
|---|---|---:|
| Paid to holders per year | $65.97M × 365/90 | $267.54M |
| Circulating supply | 281.32B → 349.73B PUMP | +68.40B (+24.32%) |
| New supply per year | 68.40B × $0.002316 = $158.41M per 90 days, × 365/90 | $642.45M |
| Net to holders | $267.54M − $642.45M | −$374.91M |
| Headline → net yield | ÷ $809.91M | 33.03% → **−46.29%** |

Pump.fun pays holders more than the other fifteen tokens together ($267.5M of the $402.7M total). The negative result rests on how its circulating supply moved, and that movement came in steps, not as a steady flow:

| Date | Day-over-day change in implied circulating supply |
|---|---:|
| 15 Sep 2026 | +20.5% (281.5B → 340.4B) |
| 20 Nov 2026 | +36.7% |
| 21 Nov 2026 | −22.7% (a one-day spike that mostly reversed; the level ended about 5.65% higher) |
| Every other day | about −0.05% a day (supply drifting down) |

A step like 15 September is what a vesting cliff looks like, but CoinGecko reclassifying supply looks the same in market data. Ballast cannot tell the two apart from prices and market caps alone, so it counts every step and shows the "largest one-day jump" warning in the detail sheet. Without the three step days, PUMP's circulating supply would have fallen 2.36% and its net yield would equal its headline yield, +33.03%. This is also why the hero does not open on PUMP: the page prefers an example whose supply did not jump more than 5% in one day.

### 7.5 Wormhole (W): a token that is not on the board

`GET /api/check?mint=85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ` (12 December 2026):

| Step | Value |
|---|---:|
| CoinGecko onchain lookup | `wormhole` (Wormhole, W) |
| Holder revenue on DefiLlama | none recorded, treated as 0 |
| Circulating supply | 6.455B → 6.940B (+7.51%) |
| New supply per year | $13.91M |
| Market cap | $49.09M |
| Net yield | **−28.33%** |
| Verdict | Adrift |
| Mint authority on Solana | revoked; Solana mint supply 9.99996B |

### 7.6 How much of each result rests on one-day steps

The table below repeats the calculation with every one-day move in circulating supply beyond ±5% removed, using the same daily CoinGecko series the build used. It shows which results are steady flows and which depend on a few days that may be unlocks or may be data changes.

| Token | One-day moves beyond ±5% inside the window | Supply change, as published | Supply change without those days | Net yield, as published | Net yield without those days | Verdict without those days |
|---|---|---:|---:|---:|---:|---|
| **RAY** | none | +0.08% | +0.08% | +7.24% | +7.24% | Holds weight |
| **JUP** | none | 0.00% | 0.00% | +5.42% | +5.42% | Holds weight |
| **ORCA** | none | −0.02% | −0.02% | +4.78% | +4.78% | Holds weight |
| **MPLX** | none | +0.03% | +0.03% | +4.38% | +4.38% | Holds weight |
| **PYTH** | none | +0.07% | +0.07% | +2.10% | +2.10% | Light load |
| **CLOUD** | 2026-09-26 −16.2%; 2026-10-12 +17.6%; 2026-10-17 −18.9% | −19.92% | +0.27% | 0.00% | −1.36% | Adrift |
| **PRCL** | none | +0.95% | +0.95% | −3.81% | −3.81% | Adrift |
| **MET** | none | +3.87% | +3.87% | −8.60% | −8.60% | Cheap-looking trap |
| **DRIFT** | none | +2.58% | +2.58% | −10.21% | −10.21% | Adrift |
| **ORE** | none | +7.87% | +7.87% | −19.17% | −19.17% | Cheap-looking trap |
| **JTO** | none | +6.24% | +6.24% | −22.98% | −22.98% | Adrift |
| **RENDER** | none | +7.31% | +7.31% | −27.64% | −27.64% | Adrift |
| **DBR** | 2026-10-20 +10.2% | +10.20% | +0.01% | −32.11% | +5.36% | Holds weight (changes) |
| **KMNO** | none | +12.35% | +12.35% | −44.57% | −44.57% | Adrift |
| **PUMP** | 2026-09-15 +20.5%; 2026-11-20 +36.7%; 2026-11-21 −22.7% | +24.32% | −2.36% | −46.29% | +33.03% | Holds weight (changes) |
| **GEOD** | 2026-10-30 +61.1% | +63.04% | +1.18% | −156.81% | −2.94% | Cheap-looking trap |

How to read it:

- **Twelve tokens have no such day.** Their results are the same either way: RAY, JUP, ORCA, MPLX, PYTH, PRCL, MET, DRIFT, ORE, JTO, RENDER and KMNO (RENDER's largest day is +4.30%, under the line).
- **PUMP and DBR change verdict.** Both look negative because of step days. If those steps are real releases, the published result stands; if they are reclassifications, both hold weight.
- **GEOD stays negative** (−2.94% instead of −156.81%): most of its dilution comes from one day, 30 October 2026, when its circulating supply rose 61.1%.
- **CLOUD moves the other way**: its supply swung down, up and down again in three single days; without them, it would show a small dilution instead of none.

The live app shows the warning for any token whose largest one-day jump exceeds 5%, so a reader sees this caveat next to the number.

---

## 8. Token profiles: all 16 tokens

One profile per token, in board order. Each one shows the complete arithmetic from raw inputs to verdict, the supply and onchain facts, a summary of the last twelve months, and (folded) every monthly point behind the chart in the detail sheet. All numbers are from the stamped snapshot; monthly points are taken at 00:00 UTC every 30 days back from the build day, so the last point (11 December, 00:00 UTC) can differ slightly from the build-time figures (11 December, 17:33 UTC).

### 8.1 RAY · Raydium: Holds weight

Categories on CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Yield Farming. [Website](https://raydium.io/) · [CoinGecko](https://www.coingecko.com/en/coins/raydium) · [DefiLlama](https://defillama.com/protocol/raydium) · [Solana Explorer](https://explorer.solana.com/address/4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $1.1438 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $308.80M | Same chart and time. The board column shows $308.47M from `/coins/markets` |
| Holder revenue, last 90 days | $5.77M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $23.40M | $5.77M × 365/90 |
| Circulating supply 90 days ago | 269.74M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 269.96M | Market cap ÷ price at build time |
| Net change in supply | 224.8K (+0.08%) | Now minus 90 days ago |
| Net change, valued, per year | $1.04M | 224.8K × $1.1438 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $1.04M | max(0, $1.04M + $0) |
| Net to holders per year | $22.36M | $23.40M − $1.04M |
| Headline yield | 7.58% | $23.40M ÷ $308.80M |
| Net yield | **+7.24%** | $22.36M ÷ $308.80M |
| P/E headline → Ballast | 13.2× → 13.8× | Market cap ÷ paid, then market cap ÷ net |
| Share of payouts eaten | 4.5% | New supply ÷ paid to holders |
| Verdict | **Holds weight** | net yield +7.24% is 3% or more |

- Largest one-day rise in circulating supply inside the window: 0.05% on 2026-09-29, below the 5% warning line.
- Still locked: FDV $634.15M is 105.6% above the market cap of $308.47M (max supply 555.00M, total 555.00M, circulating 269.96M).
- Onchain (Solana mainnet, slot 480287435): mint `4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 555.00M, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from +2.4% (2026-09-12) to +11.2% (2026-02-14) and was positive at 13 of 13 points. Paid to holders per year went from $27.34M to $23.40M; new supply per year from $1.23M to $1.05M.

<details><summary>RAY: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.9606 | $258.03M | $27.34M | $1.23M | 10.6% | +10.1% |
| 2026-01-15 | $1.2311 | $330.67M | $22.95M | $2.44M | 6.9% | +6.2% |
| 2026-02-14 | $0.6208 | $166.94M | $21.13M | $2.38M | 12.7% | +11.2% |
| 2026-03-16 | $0.6294 | $169.11M | $18.65M | $230.9K | 11.0% | +10.9% |
| 2026-04-15 | $0.6463 | $173.65M | $14.91M | $264.0K | 8.6% | +8.4% |
| 2026-05-15 | $0.7923 | $213.09M | $11.88M | $230.3K | 5.6% | +5.5% |
| 2026-06-14 | $0.6135 | $165.11M | $9.32M | $1.00M | 5.6% | +5.0% |
| 2026-07-14 | $0.6651 | $179.12M | $8.08M | $1.66M | 4.5% | +3.6% |
| 2026-08-13 | $0.6340 | $170.86M | $7.05M | $1.40M | 4.1% | +3.3% |
| 2026-09-12 | $1.6688 | $450.14M | $15.01M | $4.30M | 3.3% | +2.4% |
| 2026-10-12 | $2.4103 | $650.46M | $27.35M | $5.37M | 4.2% | +3.4% |
| 2026-11-11 | $1.6253 | $438.77M | $29.95M | $2.96M | 6.8% | +6.1% |
| 2026-12-11 | $1.1529 | $311.24M | $23.40M | $1.05M | 7.5% | +7.2% |

</details>

### 8.2 JUP · Jupiter: Holds weight

Categories on CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Perpetuals. [CoinGecko](https://www.coingecko.com/en/coins/jupiter-exchange-solana) · [DefiLlama](https://defillama.com/protocol/jupiter) · [Solana Explorer](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.1904 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $632.15M | Same chart and time. The board column shows $630.19M from `/coins/markets` |
| Holder revenue, last 90 days | $8.45M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $34.25M | $8.45M × 365/90 |
| Circulating supply 90 days ago | 3.319B | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 3.319B | Market cap ÷ price at build time |
| Net change in supply | 0 (0.00%) | Now minus 90 days ago |
| Net change, valued, per year | $0 | 0 × $0.1904 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $0 | max(0, $0 + $0) |
| Net to holders per year | $34.25M | $34.25M − $0 |
| Headline yield | 5.42% | $34.25M ÷ $632.15M |
| Net yield | **+5.42%** | $34.25M ÷ $632.15M |
| P/E headline → Ballast | 18.5× → 18.5× | Market cap ÷ paid, then market cap ÷ net |
| Share of payouts eaten | 0.0% | New supply ÷ paid to holders |
| Verdict | **Holds weight** | net yield +5.42% is 3% or more |

- Circulating supply fell by 0 tokens (0.00%). Ballast does not count a fall that burns do not explain as a gain, so new supply is zero and the net yield equals the headline yield.
- Largest one-day rise in circulating supply inside the window: 0.00% on 2026-09-27, below the 5% warning line.
- Still locked: FDV 1.30B is 106.7% above the market cap of $630.19M (max supply 10.000B, total 6.861B, circulating 3.319B).
- Onchain (Solana mainnet, slot 480287423): mint `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 6.861B, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −33.3% (2026-04-15) to +10.2% (2025-12-16) and was positive at 10 of 13 points. Paid to holders per year went from $79.20M to $34.25M; new supply per year from $18.90M to $0.

<details><summary>JUP: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.1893 | $593.83M | $79.20M | $18.90M | 13.3% | +10.2% |
| 2026-01-15 | $0.2324 | $741.50M | $60.90M | $25.00M | 8.2% | +4.8% |
| 2026-02-14 | $0.1536 | $498.11M | $61.26M | $15.52M | 12.3% | +9.2% |
| 2026-03-16 | $0.1639 | $573.31M | $53.29M | $239.61M | 9.3% | −32.5% |
| 2026-04-15 | $0.1652 | $586.67M | $45.86M | $241.50M | 7.8% | −33.3% |
| 2026-05-15 | $0.2246 | $745.85M | $32.77M | $69.62M | 4.4% | −4.9% |
| 2026-06-14 | $0.1737 | $576.70M | $30.83M | $0 | 5.3% | +5.3% |
| 2026-07-14 | $0.2070 | $687.22M | $31.80M | $0 | 4.6% | +4.6% |
| 2026-08-13 | $0.1706 | $566.38M | $26.24M | $0 | 4.6% | +4.6% |
| 2026-09-12 | $0.2452 | $813.88M | $27.17M | $0 | 3.3% | +3.3% |
| 2026-10-12 | $0.3639 | 1.21B | $25.30M | $0 | 2.1% | +2.1% |
| 2026-11-11 | $0.2541 | $843.55M | $28.40M | $0 | 3.4% | +3.4% |
| 2026-12-11 | $0.1943 | $644.80M | $34.25M | $0 | 5.3% | +5.3% |

</details>

### 8.3 ORCA · Orca: Holds weight

Categories on CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Yield Farming. [Website](https://www.orca.so/) · [CoinGecko](https://www.coingecko.com/en/coins/orca) · [DefiLlama](https://defillama.com/protocol/orca) · [Solana Explorer](https://explorer.solana.com/address/orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $1.0104 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $61.42M | Same chart and time. The board column shows $61.21M from `/coins/markets` |
| Holder revenue, last 90 days | $723.8K | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $2.94M | $723.8K × 365/90 |
| Circulating supply 90 days ago | 60.80M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 60.79M | Market cap ÷ price at build time |
| Net change in supply | −11.4K (−0.02%) | Now minus 90 days ago |
| Net change, valued, per year | −$46.8K | −11.4K × $1.0104 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $0 | max(0, −$46.8K + $0) |
| Net to holders per year | $2.94M | $2.94M − $0 |
| Headline yield | 4.78% | $2.94M ÷ $61.42M |
| Net yield | **+4.78%** | $2.94M ÷ $61.42M |
| P/E headline → Ballast | 20.9× → 20.9× | Market cap ÷ paid, then market cap ÷ net |
| Share of payouts eaten | 0.0% | New supply ÷ paid to holders |
| Verdict | **Holds weight** | net yield +4.78% is 3% or more |

- Circulating supply fell by 11.4K tokens (−0.02%). Ballast does not count a fall that burns do not explain as a gain, so new supply is zero and the net yield equals the headline yield.
- Largest one-day rise in circulating supply inside the window: 0.00% on 2026-11-29, below the 5% warning line.
- Still locked: FDV $75.50M is 23.4% above the market cap of $61.21M (max supply 100.00M, total 75.00M, circulating 60.80M).
- Onchain (Solana mainnet, slot 480287465): mint `orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE`, program SPL Token, mint authority **active** (more tokens can still be minted), freeze authority none, onchain supply 75.00M, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −1.8% (2026-05-15) to +5.7% (2026-02-14) and was positive at 11 of 13 points. Paid to holders per year went from $2.83M to $2.94M; new supply per year from $467.2K to $0.

<details><summary>ORCA: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $1.0567 | $63.47M | $2.83M | $467.2K | 4.5% | +3.7% |
| 2026-01-15 | $1.2116 | $72.89M | $2.57M | $151.7K | 3.5% | +3.3% |
| 2026-02-14 | $0.7922 | $47.66M | $2.78M | $74.1K | 5.8% | +5.7% |
| 2026-03-16 | $0.9592 | $57.71M | $2.96M | $373.2K | 5.1% | +4.5% |
| 2026-04-15 | $0.8859 | $53.86M | $2.75M | $2.31M | 5.1% | +0.8% |
| 2026-05-15 | $1.4468 | $87.97M | $2.15M | $3.76M | 2.4% | −1.8% |
| 2026-06-14 | $1.1482 | $69.81M | $1.90M | $2.99M | 2.7% | −1.6% |
| 2026-07-14 | $1.1366 | $69.10M | $1.98M | $0 | 2.9% | +2.9% |
| 2026-08-13 | $1.0259 | $62.37M | $1.74M | $0 | 2.8% | +2.8% |
| 2026-09-12 | $1.4658 | $89.12M | $2.60M | $0 | 2.9% | +2.9% |
| 2026-10-12 | $2.3527 | $143.04M | $3.74M | $0 | 2.6% | +2.6% |
| 2026-11-11 | $1.2701 | $77.22M | $4.19M | $0 | 5.4% | +5.4% |
| 2026-12-11 | $1.0021 | $60.93M | $2.94M | $0 | 4.8% | +4.8% |

</details>

### 8.4 MPLX · Metaplex: Holds weight

Categories on CoinGecko: Gaming (GameFi), NFT, BNB Chain Ecosystem, Solana Ecosystem. [Website](https://www.metaplex.com/) · [CoinGecko](https://www.coingecko.com/en/coins/metaplex) · [DefiLlama](https://defillama.com/protocol/metaplex) · [Solana Explorer](https://explorer.solana.com/address/METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.04130 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $19.43M | Same chart and time. The board column shows $19.47M from `/coins/markets` |
| Holder revenue, last 90 days | $214.9K | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $871.5K | $214.9K × 365/90 |
| Circulating supply 90 days ago | 470.50M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 470.62M | Market cap ÷ price at build time |
| Net change in supply | 122.7K (+0.03%) | Now minus 90 days ago |
| Net change, valued, per year | $20.6K | 122.7K × $0.04130 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $20.6K | max(0, $20.6K + $0) |
| Net to holders per year | $851.0K | $871.5K − $20.6K |
| Headline yield | 4.48% | $871.5K ÷ $19.43M |
| Net yield | **+4.38%** | $851.0K ÷ $19.43M |
| P/E headline → Ballast | 22.3× → 22.8× | Market cap ÷ paid, then market cap ÷ net |
| Share of payouts eaten | 2.4% | New supply ÷ paid to holders |
| Verdict | **Holds weight** | net yield +4.38% is 3% or more |

- Largest one-day rise in circulating supply inside the window: 0.46% on 2026-10-20, below the 5% warning line.
- Still locked: FDV $41.37M is 112.5% above the market cap of $19.47M (max supply 1.000B, total 1.000B, circulating 470.62M).
- Onchain (Solana mainnet, slot 480287498): mint `METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m`, program SPL Token, mint authority **active** (more tokens can still be minted), freeze authority none, onchain supply 999.98M, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from +4.0% (2026-12-11) to +21.4% (2025-12-16) and was positive at 13 of 13 points. Paid to holders per year went from $8.73M to $871.5K; new supply per year from $0 to $22.3K.

<details><summary>MPLX: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.07416 | $40.84M | $8.73M | $0 | 21.4% | +21.4% |
| 2026-01-15 | $0.05085 | $26.63M | $5.54M | $0 | 20.8% | +20.8% |
| 2026-02-14 | $0.02916 | $15.16M | $3.13M | $0 | 20.7% | +20.7% |
| 2026-03-16 | $0.03427 | $17.95M | $2.60M | $0 | 14.5% | +14.5% |
| 2026-04-15 | $0.02892 | $15.05M | $2.01M | $0 | 13.3% | +13.3% |
| 2026-05-15 | $0.02563 | $13.22M | $1.35M | $0 | 10.2% | +10.2% |
| 2026-06-14 | $0.01899 | $9.74M | $1.06M | $0 | 10.9% | +10.9% |
| 2026-07-14 | $0.02726 | $13.90M | $1.25M | $0 | 9.0% | +9.0% |
| 2026-08-13 | $0.02378 | $11.34M | $1.23M | $0 | 10.8% | +10.8% |
| 2026-09-12 | $0.03287 | $15.47M | $1.41M | $0 | 9.1% | +9.1% |
| 2026-10-12 | $0.04775 | $22.38M | $1.20M | $0 | 5.4% | +5.4% |
| 2026-11-11 | $0.06117 | $28.77M | $1.20M | $0 | 4.2% | +4.2% |
| 2026-12-11 | $0.04477 | $21.07M | $871.5K | $22.3K | 4.1% | +4.0% |

</details>

### 8.5 PYTH · Pyth Network: Light load

Categories on CoinGecko: Infrastructure, Decentralized Finance (DeFi), Oracle, Analytics. [Website](https://pyth.network/) · [CoinGecko](https://www.coingecko.com/en/coins/pyth-network) · [DefiLlama](https://defillama.com/protocol/pyth) · [Solana Explorer](https://explorer.solana.com/address/HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.04148 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $326.88M | Same chart and time. The board column shows $326.35M from `/coins/markets` |
| Holder revenue, last 90 days | $1.91M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $7.74M | $1.91M × 365/90 |
| Circulating supply 90 days ago | 7.875B | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 7.880B | Market cap ÷ price at build time |
| Net change in supply | 5.15M (+0.07%) | Now minus 90 days ago |
| Net change, valued, per year | $867.1K | 5.15M × $0.04148 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $867.1K | max(0, $867.1K + $0) |
| Net to holders per year | $6.88M | $7.74M − $867.1K |
| Headline yield | 2.37% | $7.74M ÷ $326.88M |
| Net yield | **+2.10%** | $6.88M ÷ $326.88M |
| P/E headline → Ballast | 42.2× → 47.5× | Market cap ÷ paid, then market cap ÷ net |
| Share of payouts eaten | 11.2% | New supply ÷ paid to holders |
| Verdict | **Light load** | net yield +2.10% is above 0% but under 3% |

- Largest one-day rise in circulating supply inside the window: 0.07% on 2026-12-11, below the 5% warning line.
- Still locked: FDV $414.42M is 27.0% above the market cap of $326.35M (max supply 10.000B, total 10.000B, circulating 7.875B).
- Onchain (Solana mainnet, slot 480287443): mint `HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 10.000B, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −109.4% (2026-07-14) to +2.4% (2026-12-11) and was positive at 8 of 13 points. Paid to holders per year went from $638.0K to $7.74M; new supply per year from $834.5K to $0.

<details><summary>PYTH: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.05913 | $340.04M | $638.0K | $834.5K | 0.2% | −0.1% |
| 2026-01-15 | $0.06960 | $400.20M | $857.9K | $5.18M | 0.2% | −1.1% |
| 2026-02-14 | $0.04935 | $283.75M | $1.16M | $428.8K | 0.4% | +0.3% |
| 2026-03-16 | $0.04864 | $279.68M | $956.3K | $0 | 0.3% | +0.3% |
| 2026-04-15 | $0.04291 | $246.74M | $1.17M | $0 | 0.5% | +0.5% |
| 2026-05-15 | $0.05055 | $290.67M | $871.0K | $0 | 0.3% | +0.3% |
| 2026-06-14 | $0.03804 | $299.59M | $433.4K | $327.86M | 0.1% | −109.3% |
| 2026-07-14 | $0.04733 | $372.70M | $0 | $407.86M | 0.0% | −109.4% |
| 2026-08-13 | $0.04012 | $315.96M | $0 | $345.78M | 0.0% | −109.4% |
| 2026-09-12 | $0.05089 | $400.73M | $1.76M | $0 | 0.4% | +0.4% |
| 2026-10-12 | $0.07856 | $618.64M | $4.00M | $0 | 0.6% | +0.6% |
| 2026-11-11 | $0.06524 | $513.77M | $6.52M | $0 | 1.3% | +1.3% |
| 2026-12-11 | $0.04086 | $321.81M | $7.74M | $0 | 2.4% | +2.4% |

</details>

### 8.6 CLOUD · Sanctum: Adrift

Categories on CoinGecko: Decentralized Finance (DeFi), Solana Ecosystem, Liquid Staking Governance Tokens, LSDFi. [Website](https://www.sanctum.so/) · [CoinGecko](https://www.coingecko.com/en/coins/sanctum-2) · [DefiLlama](https://defillama.com/protocol/sanctum) · [Solana Explorer](https://explorer.solana.com/address/CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.04996 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $24.39M | Same chart and time. The board column shows $24.39M from `/coins/markets` |
| Holder revenue, last 90 days | $0 | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $0 | $0 × 365/90 |
| Circulating supply 90 days ago | 609.57M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 488.14M | Market cap ÷ price at build time |
| Net change in supply | −121.43M (−19.92%) | Now minus 90 days ago |
| Net change, valued, per year | −$24.60M | −121.43M × $0.04996 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $0 | max(0, −$24.60M + $0) |
| Net to holders per year | $0 | $0 − $0 |
| Headline yield | 0.00% | $0 ÷ $24.39M |
| Net yield | **0.00%** | $0 ÷ $24.39M |
| P/E headline → Ballast | – → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | – | New supply ÷ paid to holders |
| Verdict | **Adrift** | net yield 0.00% is 0% or lower and the headline yield 0.00% is under 1% |

- Circulating supply fell by 121.43M tokens (−19.92%). Ballast does not count a fall that burns do not explain as a gain, so new supply is zero and the net yield equals the headline yield.
- DefiLlama records no holder revenue for this protocol in the window, so the headline yield is 0% and any new supply makes the net yield negative.
- Largest one-day rise in circulating supply inside the window: **17.58% on 2026-10-12**. Steps this size are usually a vesting release and sometimes a change in how CoinGecko classifies supply; the detail sheet shows a warning.
- Still locked: FDV $36.47M is 49.5% above the market cap of $24.39M (max supply 1.000B, total 729.96M, circulating 488.16M).
- Onchain (Solana mainnet, slot 480287523): mint `CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 729.96M, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −37.2% (2025-12-16) to 0.0% (2026-11-11) and was positive at 0 of 13 points. Paid to holders per year went from $0 to $0; new supply per year from $16.41M to $0.

<details><summary>CLOUD: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.08578 | $44.13M | $0 | $16.41M | 0.0% | −37.2% |
| 2026-01-15 | $0.06916 | $36.32M | $0 | $8.84M | 0.0% | −24.4% |
| 2026-02-14 | $0.04171 | $22.34M | $0 | $5.22M | 0.0% | −23.4% |
| 2026-03-16 | $0.03810 | $20.81M | $0 | $4.90M | 0.0% | −23.6% |
| 2026-04-15 | $0.02205 | $12.28M | $0 | $2.83M | 0.0% | −23.1% |
| 2026-05-15 | $0.02351 | $13.34M | $0 | $3.02M | 0.0% | −22.6% |
| 2026-06-14 | $0.01311 | $7.58M | $0 | $1.68M | 0.0% | −22.2% |
| 2026-07-14 | $0.01967 | $11.58M | $0 | $2.53M | 0.0% | −21.8% |
| 2026-08-13 | $0.02188 | $13.11M | $0 | $2.81M | 0.0% | −21.4% |
| 2026-09-12 | $0.03902 | $23.78M | $0 | $5.01M | 0.0% | −21.1% |
| 2026-10-12 | $0.06947 | $42.44M | $0 | $6.31M | 0.0% | −14.9% |
| 2026-11-11 | $0.04382 | $21.73M | $0 | $0 | 0.0% | 0.0% |
| 2026-12-11 | $0.05207 | $25.42M | $0 | $0 | 0.0% | 0.0% |

</details>

### 8.7 PRCL · Parcl: Adrift

Categories on CoinGecko: Tokenized Real Estate, Decentralized Finance (DeFi), Tokenized Assets, Derivatives. [Website](https://www.parcl.co) · [CoinGecko](https://www.coingecko.com/en/coins/parcl) · [DefiLlama](https://defillama.com/protocol/parcl) · [Solana Explorer](https://explorer.solana.com/address/4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.004031 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $3.68M | Same chart and time. The board column shows $3.67M from `/coins/markets` |
| Holder revenue, last 90 days | $0 | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $0 | $0 × 365/90 |
| Circulating supply 90 days ago | 904.70M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 913.27M | Market cap ÷ price at build time |
| Net change in supply | 8.57M (+0.95%) | Now minus 90 days ago |
| Net change, valued, per year | $140.1K | 8.57M × $0.004031 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $140.1K | max(0, $140.1K + $0) |
| Net to holders per year | −$140.1K | $0 − $140.1K |
| Headline yield | 0.00% | $0 ÷ $3.68M |
| Net yield | **−3.81%** | −$140.1K ÷ $3.68M |
| P/E headline → Ballast | – → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | – | New supply ÷ paid to holders |
| Verdict | **Adrift** | net yield −3.81% is 0% or lower and the headline yield 0.00% is under 1% |

- DefiLlama records no holder revenue for this protocol in the window, so the headline yield is 0% and any new supply makes the net yield negative.
- Largest one-day rise in circulating supply inside the window: 0.32% on 2026-10-17, below the 5% warning line.
- Still locked: FDV $4.02M is 9.5% above the market cap of $3.67M (max supply 1.000B, total 999.99M, circulating 913.27M).
- Onchain (Solana mainnet, slot 480287535): mint `4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs`, program SPL Token, mint authority **active** (more tokens can still be minted), freeze authority none, onchain supply 999.99M, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −201.0% (2026-07-14) to 0.0% (2026-10-12) and was positive at 0 of 13 points. Paid to holders per year went from $0 to $0; new supply per year from $2.23M to $142.8K.

<details><summary>PRCL: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.02071 | $9.40M | $0 | $2.23M | 0.0% | −23.7% |
| 2026-01-15 | $0.02926 | $13.93M | $0 | $4.95M | 0.0% | −35.6% |
| 2026-02-14 | $0.02162 | $10.47M | $0 | $2.66M | 0.0% | −25.4% |
| 2026-03-16 | $0.01702 | $8.55M | $0 | $3.35M | 0.0% | −39.2% |
| 2026-04-15 | $0.01386 | $6.99M | $0 | $1.60M | 0.0% | −22.9% |
| 2026-05-15 | $0.01379 | $7.17M | $0 | $2.00M | 0.0% | −27.9% |
| 2026-06-14 | $0.008007 | $4.31M | $0 | $1.18M | 0.0% | −27.3% |
| 2026-07-14 | $0.006397 | $6.40M | $0 | $12.85M | 0.0% | −201.0% |
| 2026-08-13 | $0.005121 | $4.61M | $0 | $7.88M | 0.0% | −171.2% |
| 2026-09-12 | $0.005759 | $5.21M | $0 | $8.55M | 0.0% | −164.1% |
| 2026-10-12 | $0.006163 | $5.59M | $0 | $0 | 0.0% | 0.0% |
| 2026-11-11 | $0.005712 | $5.21M | $0 | $283.4K | 0.0% | −5.4% |
| 2026-12-11 | $0.004108 | $3.75M | $0 | $142.8K | 0.0% | −3.8% |

</details>

### 8.8 MET · Meteora: Cheap-looking trap

Categories on CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Solana Ecosystem. [Website](https://www.meteora.ag/) · [CoinGecko](https://www.coingecko.com/en/coins/meteora) · [DefiLlama](https://defillama.com/protocol/meteora) · [Solana Explorer](https://explorer.solana.com/address/METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.1670 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $95.55M | Same chart and time. The board column shows $95.48M from `/coins/markets` |
| Holder revenue, last 90 days | $1.54M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $6.24M | $1.54M × 365/90 |
| Circulating supply 90 days ago | 550.90M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 572.25M | Market cap ÷ price at build time |
| Net change in supply | 21.34M (+3.87%) | Now minus 90 days ago |
| Net change, valued, per year | $14.45M | 21.34M × $0.1670 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $14.45M | max(0, $14.45M + $0) |
| Net to holders per year | −$8.22M | $6.24M − $14.45M |
| Headline yield | 6.53% | $6.24M ÷ $95.55M |
| Net yield | **−8.60%** | −$8.22M ÷ $95.55M |
| P/E headline → Ballast | 15.3× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 231.7% | New supply ÷ paid to holders |
| Verdict | **Cheap-looking trap** | net yield −8.60% is 0% or lower while the headline yield 6.53% is 1% or more |

- Largest one-day rise in circulating supply inside the window: 0.87% on 2026-09-26, below the 5% warning line.
- Still locked: FDV $166.38M is 74.3% above the market cap of $95.48M (max supply 1.000B, total 997.72M, circulating 572.54M).
- Onchain (Solana mainnet, slot 480287461): mint `METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 997.72M, 0.00% against CoinGecko's total supply.
- Twelve months: 11 monthly points with a full 90-day window, from 2026-02-14 to 2026-12-11. Net yield ranged from −353.0% (2026-08-13) to +35.5% (2026-05-15) and was positive at 2 of 11 points. Paid to holders per year went from $22.63M to $6.24M; new supply per year from $19.37M to $14.81M.

<details><summary>MET: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2026-02-14 | $0.2223 | $111.04M | $22.63M | $19.37M | 20.4% | +2.9% |
| 2026-03-16 | $0.1627 | $82.44M | $0 | $14.80M | 0.0% | −18.0% |
| 2026-04-15 | $0.1344 | $69.07M | $3.81M | $11.81M | 5.5% | −11.6% |
| 2026-05-15 | $0.1603 | $11.30M | $4.02M | $0 | 35.5% | +35.5% |
| 2026-06-14 | $0.1051 | $55.65M | $4.02M | $9.68M | 7.2% | −10.2% |
| 2026-07-14 | $0.1473 | $79.02M | $204.6K | $13.55M | 0.3% | −16.9% |
| 2026-08-13 | $0.1574 | $85.61M | $0 | $302.19M | 0.0% | −353.0% |
| 2026-09-12 | $0.2311 | $127.30M | $771.7K | $20.21M | 0.6% | −15.3% |
| 2026-10-12 | $0.4240 | $236.62M | $3.61M | $37.08M | 1.5% | −14.1% |
| 2026-11-11 | $0.2972 | $167.99M | $5.51M | $25.88M | 3.3% | −12.1% |
| 2026-12-11 | $0.1688 | $96.66M | $6.24M | $14.81M | 6.5% | −8.9% |

</details>

### 8.9 DRIFT · Drift: Adrift

Categories on CoinGecko: Decentralized Finance (DeFi), Derivatives, Prediction Markets, Perpetuals. [Website](https://app.drift.trade/) · [CoinGecko](https://www.coingecko.com/en/coins/drift-protocol) · [DefiLlama](https://defillama.com/protocol/drift) · [Solana Explorer](https://explorer.solana.com/address/DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.007183 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $5.27M | Same chart and time. The board column shows $5.26M from `/coins/markets` |
| Holder revenue, last 90 days | $0 | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $0 | $0 × 365/90 |
| Circulating supply 90 days ago | 715.23M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 733.70M | Market cap ÷ price at build time |
| Net change in supply | 18.47M (+2.58%) | Now minus 90 days ago |
| Net change, valued, per year | $537.9K | 18.47M × $0.007183 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $537.9K | max(0, $537.9K + $0) |
| Net to holders per year | −$537.9K | $0 − $537.9K |
| Headline yield | 0.00% | $0 ÷ $5.27M |
| Net yield | **−10.21%** | −$537.9K ÷ $5.27M |
| P/E headline → Ballast | – → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | – | New supply ÷ paid to holders |
| Verdict | **Adrift** | net yield −10.21% is 0% or lower and the headline yield 0.00% is under 1% |

- DefiLlama records no holder revenue for this protocol in the window, so the headline yield is 0% and any new supply makes the net yield negative.
- Largest one-day rise in circulating supply inside the window: 2.35% on 2026-10-20, below the 5% warning line.
- Still locked: FDV $7.17M is 36.2% above the market cap of $5.26M (max supply 1.000B, total 1.000B, circulating 734.09M).
- Onchain (Solana mainnet, slot 480287509): mint `DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 1000.00M, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −297.1% (2026-06-14) to 0.0% (2026-03-16) and was positive at 0 of 13 points. Paid to holders per year went from $0 to $0; new supply per year from $36.61M to $532.6K.

<details><summary>DRIFT: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.1679 | $70.16M | $0 | $36.61M | 0.0% | −52.2% |
| 2026-01-15 | $0.1828 | $107.48M | $0 | $153.24M | 0.0% | −142.6% |
| 2026-02-14 | $0.1164 | $67.59M | $0 | $90.90M | 0.0% | −134.5% |
| 2026-03-16 | $0.1285 | $21.00M | $0 | $0 | 0.0% | 0.0% |
| 2026-04-15 | $0.05562 | $34.01M | $0 | $5.29M | 0.0% | −15.6% |
| 2026-05-15 | $0.04808 | $29.40M | $0 | $5.97M | 0.0% | −20.3% |
| 2026-06-14 | $0.01639 | $10.02M | $0 | $29.78M | 0.0% | −297.1% |
| 2026-07-14 | $0.01294 | $7.91M | $0 | $0 | 0.0% | 0.0% |
| 2026-08-13 | $0.01135 | $8.12M | $0 | $4.78M | 0.0% | −58.8% |
| 2026-09-12 | $0.01146 | $8.20M | $0 | $4.82M | 0.0% | −58.8% |
| 2026-10-12 | $0.01807 | $13.12M | $0 | $8.40M | 0.0% | −64.0% |
| 2026-11-11 | $0.01194 | $8.77M | $0 | $913.6K | 0.0% | −10.4% |
| 2026-12-11 | $0.006964 | $5.11M | $0 | $532.6K | 0.0% | −10.4% |

</details>

### 8.10 ORE · ORE: Cheap-looking trap

Categories on CoinGecko: Decentralized Finance (DeFi), Solana Ecosystem, Mobile Mining. [Website](https://ore.supply/) · [CoinGecko](https://www.coingecko.com/en/coins/ore) · [DefiLlama](https://defillama.com/protocol/ore-protocol) · [Solana Explorer](https://explorer.solana.com/address/oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $72.1571 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $38.18M | Same chart and time. The board column shows $38.17M from `/coins/markets` |
| Holder revenue, last 90 days | $9.81M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $39.80M | $9.81M × 365/90 |
| Circulating supply 90 days ago | 490.5K | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 529.2K | Market cap ÷ price at build time |
| Net change in supply | 38.6K (+7.87%) | Now minus 90 days ago |
| Net change, valued, per year | $11.30M | 38.6K × $72.1571 × 365/90 |
| Burn share | 90% | From `lib/universe.mjs` |
| Burned per year, added back | $35.82M | 90% × $39.80M |
| New supply per year (dilution) | $47.12M | max(0, $11.30M + $35.82M) |
| Net to holders per year | −$7.32M | $39.80M − $47.12M |
| Headline yield | 104.24% | $39.80M ÷ $38.18M |
| Net yield | **−19.17%** | −$7.32M ÷ $38.18M |
| P/E headline → Ballast | 1.0× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 118.4% | New supply ÷ paid to holders |
| Verdict | **Cheap-looking trap** | net yield −19.17% is 0% or lower while the headline yield 104.24% is 1% or more |

- ORE buries 90% of the ORE it buys back and sends 10% to stakers, so 90% of holder revenue is treated as burned.
- Largest one-day rise in circulating supply inside the window: 0.19% on 2026-10-13, below the 5% warning line.
- Still locked: FDV $38.17M is 0.0% above the market cap of $38.17M (max supply 3.00M, total 529.2K, circulating 529.2K).
- Onchain (Solana mainnet, slot 480287431): mint `oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp`, program SPL Token, mint authority **active** (more tokens can still be minted), freeze authority none, onchain supply 529.2K, +0.01% against CoinGecko's total supply.
- Twelve months: 11 monthly points with a full 90-day window, from 2026-02-14 to 2026-12-11. Net yield ranged from −24.1% (2026-11-11) to +2.4% (2026-02-14) and was positive at 1 of 11 points. Paid to holders per year went from $52.92M to $39.80M; new supply per year from $52.15M to $46.50M.

<details><summary>ORE: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2026-02-14 | $75.1791 | $32.22M | $52.92M | $52.15M | 164.3% | +2.4% |
| 2026-03-16 | $57.8365 | $25.45M | $39.09M | $41.00M | 153.6% | −7.5% |
| 2026-04-15 | $47.5279 | $21.37M | $29.22M | $31.65M | 136.7% | −11.4% |
| 2026-05-15 | $75.1387 | $34.44M | $25.05M | $31.60M | 72.7% | −19.0% |
| 2026-06-14 | $71.9435 | $33.62M | $29.79M | $34.74M | 88.6% | −14.7% |
| 2026-07-14 | $82.1091 | $39.10M | $35.33M | $40.62M | 90.4% | −13.5% |
| 2026-08-13 | $65.5315 | $31.49M | $36.11M | $38.39M | 114.7% | −7.3% |
| 2026-09-12 | $78.1293 | $38.33M | $32.43M | $36.57M | 84.6% | −10.8% |
| 2026-10-12 | $119.8913 | $60.60M | $33.13M | $44.02M | 54.7% | −18.0% |
| 2026-11-11 | $100.8092 | $52.54M | $40.16M | $52.80M | 76.4% | −24.1% |
| 2026-12-11 | $68.7886 | $36.38M | $39.80M | $46.50M | 109.4% | −18.4% |

</details>

### 8.11 JTO · Jito: Adrift

Categories on CoinGecko: Decentralized Finance (DeFi), Solana Ecosystem, Liquid Staking Governance Tokens, Multicoin Capital Portfolio. [Website](https://www.jito.network/) · [CoinGecko](https://www.coingecko.com/en/coins/jito-governance-token) · [DefiLlama](https://defillama.com/protocol/jito) · [Solana Explorer](https://explorer.solana.com/address/jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.1570 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $86.75M | Same chart and time. The board column shows $86.65M from `/coins/markets` |
| Holder revenue, last 90 days | $175.5K | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $711.8K | $175.5K × 365/90 |
| Circulating supply 90 days ago | 520.05M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 552.48M | Market cap ÷ price at build time |
| Net change in supply | 32.43M (+6.24%) | Now minus 90 days ago |
| Net change, valued, per year | $20.65M | 32.43M × $0.1570 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $20.65M | max(0, $20.65M + $0) |
| Net to holders per year | −$19.94M | $711.8K − $20.65M |
| Headline yield | 0.82% | $711.8K ÷ $86.75M |
| Net yield | **−22.98%** | −$19.94M ÷ $86.75M |
| P/E headline → Ballast | 121.9× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 2900.9% | New supply ÷ paid to holders |
| Verdict | **Adrift** | net yield −22.98% is 0% or lower and the headline yield 0.82% is under 1% |

- Largest one-day rise in circulating supply inside the window: 0.09% on 2026-10-03, below the 5% warning line.
- Still locked: FDV $156.89M is 81.1% above the market cap of $86.65M (max supply –, total 1.000B, circulating 552.30M).
- Onchain (Solana mainnet, slot 480287475): mint `jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 985.84M, −1.42% against CoinGecko's total supply. The Solana mint holds less than CoinGecko's total; the rest usually sits on another chain or has not been bridged.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −33.9% (2026-01-15) to −22.9% (2026-12-11) and was positive at 0 of 13 points. Paid to holders per year went from $0 to $711.8K; new supply per year from $49.92M to $20.33M.

<details><summary>JTO: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.3597 | $148.32M | $0 | $49.92M | 0.0% | −33.7% |
| 2026-01-15 | $0.4548 | $193.07M | $0 | $65.36M | 0.0% | −33.9% |
| 2026-02-14 | $0.2674 | $116.72M | $0 | $38.30M | 0.0% | −32.8% |
| 2026-03-16 | $0.2871 | $128.60M | $0 | $41.52M | 0.0% | −32.3% |
| 2026-04-15 | $0.3100 | $142.38M | $0 | $43.72M | 0.0% | −30.7% |
| 2026-05-15 | $0.5134 | $241.60M | $0 | $71.01M | 0.0% | −29.4% |
| 2026-06-14 | $0.5443 | $262.69M | $9.69 | $76.47M | 0.0% | −29.1% |
| 2026-07-14 | $0.6430 | $320.15M | $971.99 | $100.64M | 0.0% | −31.4% |
| 2026-08-13 | $0.5624 | $286.33M | $53.4K | $87.77M | 0.0% | −30.6% |
| 2026-09-12 | $0.4379 | $227.76M | $652.7K | $66.56M | 0.3% | −28.9% |
| 2026-10-12 | $0.5657 | $300.52M | $896.3K | $76.46M | 0.3% | −25.1% |
| 2026-11-11 | $0.3338 | $180.97M | $1.28M | $44.80M | 0.7% | −24.0% |
| 2026-12-11 | $0.1554 | $85.85M | $711.8K | $20.33M | 0.8% | −22.9% |

</details>

### 8.12 RENDER · Render: Adrift

Categories on CoinGecko: Artificial Intelligence (AI), NFT, Metaverse, Solana Ecosystem. [Website](https://renderfoundation.com) · [CoinGecko](https://www.coingecko.com/en/coins/render-token) · [DefiLlama](https://defillama.com/protocol/render-network-bme) · [Solana Explorer](https://explorer.solana.com/address/rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $1.0568 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $588.37M | Same chart and time. The board column shows $587.68M from `/coins/markets` |
| Holder revenue, last 90 days | $1.38M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $5.61M | $1.38M × 365/90 |
| Circulating supply 90 days ago | 518.78M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 556.72M | Market cap ÷ price at build time |
| Net change in supply | 37.94M (+7.31%) | Now minus 90 days ago |
| Net change, valued, per year | $162.63M | 37.94M × $1.0568 × 365/90 |
| Burn share | 100% | From `lib/universe.mjs` |
| Burned per year, added back | $5.61M | 100% × $5.61M |
| New supply per year (dilution) | $168.24M | max(0, $162.63M + $5.61M) |
| Net to holders per year | −$162.63M | $5.61M − $168.24M |
| Headline yield | 0.95% | $5.61M ÷ $588.37M |
| Net yield | **−27.64%** | −$162.63M ÷ $588.37M |
| P/E headline → Ballast | 104.8× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 2997.8% | New supply ÷ paid to holders |
| Verdict | **Adrift** | net yield −27.64% is 0% or lower and the headline yield 0.95% is under 1% |

- Render runs a burn-mint equilibrium: job fees burn RENDER, so all holder revenue is treated as burned.
- Largest one-day rise in circulating supply inside the window: 4.30% on 2026-11-12, below the 5% warning line.
- Still locked: FDV $593.73M is 1.0% above the market cap of $587.68M (max supply 644.17M, total 562.36M, circulating 556.63M).
- Onchain (Solana mainnet, slot 480287452): mint `rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof`, program SPL Token, mint authority **active** (more tokens can still be minted), freeze authority set, onchain supply 487.39M, −13.33% against CoinGecko's total supply. The Solana mint holds less than CoinGecko's total; the rest usually sits on another chain or has not been bridged.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −27.6% (2026-12-11) to 0.0% (2026-06-14) and was positive at 0 of 13 points. Paid to holders per year went from $1.85M to $5.61M; new supply per year from $3.39M to $170.36M.

<details><summary>RENDER: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $1.4068 | $729.58M | $1.85M | $3.39M | 0.3% | −0.2% |
| 2026-01-15 | $2.2682 | 1.18B | $1.87M | $2.78M | 0.2% | −0.1% |
| 2026-02-14 | $1.3741 | $712.76M | $1.60M | $3.00M | 0.2% | −0.2% |
| 2026-03-16 | $1.8993 | $985.25M | $1.58M | $2.60M | 0.2% | −0.1% |
| 2026-04-15 | $1.8318 | $950.25M | $2.02M | $2.54M | 0.2% | −0.1% |
| 2026-05-15 | $1.8989 | $985.07M | $1.95M | $2.17M | 0.2% | 0.0% |
| 2026-06-14 | $1.7720 | $919.19M | $1.78M | $1.78M | 0.2% | 0.0% |
| 2026-07-14 | $1.4910 | $773.51M | $1.08M | $1.25M | 0.1% | 0.0% |
| 2026-08-13 | $1.2534 | $650.21M | $1.31M | $1.46M | 0.2% | 0.0% |
| 2026-09-12 | $1.3904 | $721.28M | $1.70M | $1.89M | 0.2% | 0.0% |
| 2026-10-12 | $1.9958 | 1.04B | $2.24M | $2.28M | 0.2% | 0.0% |
| 2026-11-11 | $1.6124 | $860.29M | $4.68M | $101.23M | 0.5% | −11.2% |
| 2026-12-11 | $1.0732 | $597.39M | $5.61M | $170.36M | 0.9% | −27.6% |

</details>

### 8.13 DBR · deBridge: Cheap-looking trap

Categories on CoinGecko: Solana Ecosystem, Bridge Governance Tokens, Cross-chain Communication, Intent. [Website](https://debridge.com) · [CoinGecko](https://www.coingecko.com/en/coins/debridge) · [DefiLlama](https://defillama.com/protocol/debridge) · [Solana Explorer](https://explorer.solana.com/address/DBRiDgJAMsM95moTzJs7M9LnkGErpbv9v6CUR1DXnUu5)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.01320 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $86.22M | Same chart and time. The board column shows $86.22M from `/coins/markets` |
| Holder revenue, last 90 days | $1.15M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $4.66M | $1.15M × 365/90 |
| Circulating supply 90 days ago | 5.929B | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 6.533B | Market cap ÷ price at build time |
| Net change in supply | 604.45M (+10.20%) | Now minus 90 days ago |
| Net change, valued, per year | $32.35M | 604.45M × $0.01320 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $32.35M | max(0, $32.35M + $0) |
| Net to holders per year | −$27.69M | $4.66M − $32.35M |
| Headline yield | 5.41% | $4.66M ÷ $86.22M |
| Net yield | **−32.11%** | −$27.69M ÷ $86.22M |
| P/E headline → Ballast | 18.5× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 693.9% | New supply ÷ paid to holders |
| Verdict | **Cheap-looking trap** | net yield −32.11% is 0% or lower while the headline yield 5.41% is 1% or more |

- Largest one-day rise in circulating supply inside the window: **10.18% on 2026-10-20**. Steps this size are usually a vesting release and sometimes a change in how CoinGecko classifies supply; the detail sheet shows a warning.
- Still locked: FDV $131.99M is 53.1% above the market cap of $86.22M (max supply 10.000B, total 10.000B, circulating 6.532B).
- Onchain (Solana mainnet, slot 480287489): mint `DBRiDgJAMsM95moTzJs7M9LnkGErpbv9v6CUR1DXnUu5`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 10.000B, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −48.8% (2026-01-15) to −31.5% (2026-11-11) and was positive at 0 of 13 points. Paid to holders per year went from $14.51M to $4.66M; new supply per year from $50.86M to $32.14M.

<details><summary>DBR: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.02098 | $86.28M | $14.51M | $50.86M | 16.8% | −42.1% |
| 2026-01-15 | $0.01785 | $73.52M | $8.14M | $44.00M | 11.1% | −48.8% |
| 2026-02-14 | $0.01590 | $75.07M | $7.56M | $39.14M | 10.1% | −42.1% |
| 2026-03-16 | $0.01647 | $77.74M | $7.28M | $40.70M | 9.4% | −43.0% |
| 2026-04-15 | $0.01383 | $65.32M | $7.36M | $33.86M | 11.3% | −40.6% |
| 2026-05-15 | $0.01417 | $75.45M | $5.83M | $34.68M | 7.7% | −38.2% |
| 2026-06-14 | $0.01581 | $84.21M | $6.06M | $38.71M | 7.2% | −38.8% |
| 2026-07-14 | $0.01624 | $86.47M | $6.81M | $39.75M | 7.9% | −38.1% |
| 2026-08-13 | $0.01495 | $88.64M | $6.22M | $36.60M | 7.0% | −34.3% |
| 2026-09-12 | $0.01535 | $90.98M | $5.94M | $37.56M | 6.5% | −34.8% |
| 2026-10-12 | $0.01940 | $114.99M | $4.92M | $47.48M | 4.3% | −37.0% |
| 2026-11-11 | $0.01306 | $85.34M | $5.08M | $31.98M | 6.0% | −31.5% |
| 2026-12-11 | $0.01313 | $85.78M | $4.66M | $32.14M | 5.4% | −32.0% |

</details>

### 8.14 KMNO · Kamino: Adrift

Categories on CoinGecko: Decentralized Finance (DeFi), Lending/Borrowing Protocols, Solana Ecosystem, Binance Alpha Spotlight. [Website](https://kamino.com/) · [CoinGecko](https://www.coingecko.com/en/coins/kamino) · [DefiLlama](https://defillama.com/protocol/kamino) · [Solana Explorer](https://explorer.solana.com/address/KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.01852 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $114.64M | Same chart and time. The board column shows $114.57M from `/coins/markets` |
| Holder revenue, last 90 days | $0 | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $0 | $0 × 365/90 |
| Circulating supply 90 days ago | 5.510B | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 6.190B | Market cap ÷ price at build time |
| Net change in supply | 680.30M (+12.35%) | Now minus 90 days ago |
| Net change, valued, per year | $51.10M | 680.30M × $0.01852 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $51.10M | max(0, $51.10M + $0) |
| Net to holders per year | −$51.10M | $0 − $51.10M |
| Headline yield | 0.00% | $0 ÷ $114.64M |
| Net yield | **−44.57%** | −$51.10M ÷ $114.64M |
| P/E headline → Ballast | – → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | – | New supply ÷ paid to holders |
| Verdict | **Adrift** | net yield −44.57% is 0% or lower and the headline yield 0.00% is under 1% |

- DefiLlama records no holder revenue for this protocol in the window, so the headline yield is 0% and any new supply makes the net yield negative.
- Largest one-day rise in circulating supply inside the window: 0.14% on 2026-09-14, below the 5% warning line.
- Still locked: FDV $184.93M is 61.4% above the market cap of $114.57M (max supply 10.000B, total 10.000B, circulating 6.195B).
- Onchain (Solana mainnet, slot 480287503): mint `KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS`, program SPL Token, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 10.000B, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −79.1% (2025-12-16) to −44.4% (2026-12-11) and was positive at 0 of 13 points. Paid to holders per year went from $0 to $0; new supply per year from $163.32M to $50.41M.

<details><summary>KMNO: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.05943 | $206.52M | $0 | $163.32M | 0.0% | −79.1% |
| 2026-01-15 | $0.05498 | $203.52M | $0 | $151.97M | 0.0% | −74.7% |
| 2026-02-14 | $0.02940 | $115.48M | $0 | $80.14M | 0.0% | −69.4% |
| 2026-03-16 | $0.02189 | $90.90M | $0 | $60.19M | 0.0% | −66.2% |
| 2026-04-15 | $0.02002 | $87.70M | $0 | $55.07M | 0.0% | −62.8% |
| 2026-05-15 | $0.02278 | $104.91M | $0 | $62.64M | 0.0% | −59.7% |
| 2026-06-14 | $0.01765 | $85.29M | $0 | $48.55M | 0.0% | −56.9% |
| 2026-07-14 | $0.01844 | $93.24M | $0 | $50.70M | 0.0% | −54.4% |
| 2026-08-13 | $0.01814 | $95.87M | $0 | $49.90M | 0.0% | −52.0% |
| 2026-09-12 | $0.02528 | $139.28M | $0 | $69.52M | 0.0% | −49.9% |
| 2026-10-12 | $0.03797 | $217.78M | $0 | $104.42M | 0.0% | −47.9% |
| 2026-11-11 | $0.03217 | $191.76M | $0 | $88.45M | 0.0% | −46.1% |
| 2026-12-11 | $0.01833 | $113.42M | $0 | $50.41M | 0.0% | −44.4% |

</details>

### 8.15 PUMP · Pump.fun: Cheap-looking trap

Categories on CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, SocialFi, Decentralized Finance (DeFi). [Website](https://pump.fun/board) · [CoinGecko](https://www.coingecko.com/en/coins/pump-fun) · [DefiLlama](https://defillama.com/protocol/pump) · [Solana Explorer](https://explorer.solana.com/address/pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.002316 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $809.91M | Same chart and time. The board column shows $809.62M from `/coins/markets` |
| Holder revenue, last 90 days | $65.97M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $267.54M | $65.97M × 365/90 |
| Circulating supply 90 days ago | 281.321B | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 349.725B | Market cap ÷ price at build time |
| Net change in supply | 68.404B (+24.32%) | Now minus 90 days ago |
| Net change, valued, per year | $642.45M | 68.404B × $0.002316 × 365/90 |
| Burn share | 0% | No burn: buybacks are held or paid out |
| Burned per year, added back | $0 | 0 |
| New supply per year (dilution) | $642.45M | max(0, $642.45M + $0) |
| Net to holders per year | −$374.91M | $267.54M − $642.45M |
| Headline yield | 33.03% | $267.54M ÷ $809.91M |
| Net yield | **−46.29%** | −$374.91M ÷ $809.91M |
| P/E headline → Ballast | 3.0× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 240.1% | New supply ÷ paid to holders |
| Verdict | **Cheap-looking trap** | net yield −46.29% is 0% or lower while the headline yield 33.03% is 1% or more |

- Largest one-day rise in circulating supply inside the window: **36.68% on 2026-11-20**. Steps this size are usually a vesting release and sometimes a change in how CoinGecko classifies supply; the detail sheet shows a warning.
- Still locked: FDV 1.89B is 133.8% above the market cap of $809.62M (max supply 1000.000B, total 817.585B, circulating 349.725B).
- Onchain (Solana mainnet, slot 480287418): mint `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn`, program Token-2022, mint authority **revoked** (no new tokens can be minted onchain), freeze authority none, onchain supply 817.573B, 0.00% against CoinGecko's total supply.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −132.8% (2026-10-12) to +74.8% (2026-04-15) and was positive at 8 of 13 points. Paid to holders per year went from $433.32M to $267.54M; new supply per year from $0 to $662.45M.

<details><summary>PUMP: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.002519 | $756.76M | $433.32M | $0 | 57.3% | +57.3% |
| 2026-01-15 | $0.002804 | $796.61M | $397.61M | $0 | 49.9% | +49.9% |
| 2026-02-14 | $0.002087 | $555.84M | $369.95M | $0 | 66.6% | +66.6% |
| 2026-03-16 | $0.001954 | $505.50M | $351.17M | $0 | 69.5% | +69.5% |
| 2026-04-15 | $0.001831 | $449.34M | $336.09M | $0 | 74.8% | +74.8% |
| 2026-05-15 | $0.001886 | $432.64M | $303.06M | $0 | 70.0% | +70.0% |
| 2026-06-14 | $0.001539 | $340.67M | $245.66M | $0 | 72.1% | +72.1% |
| 2026-07-14 | $0.001479 | $314.20M | $194.46M | $0 | 61.9% | +61.9% |
| 2026-08-13 | $0.002751 | $725.62M | $181.95M | $383.33M | 25.1% | −27.8% |
| 2026-09-12 | $0.003586 | 1.01B | $232.70M | $871.87M | 23.1% | −63.4% |
| 2026-10-12 | $0.005625 | 1.89B | $298.56M | 2.80B | 15.8% | −132.8% |
| 2026-11-11 | $0.003503 | 1.17B | $311.01M | 1.01B | 26.5% | −59.4% |
| 2026-12-11 | $0.002383 | $833.82M | $267.54M | $662.45M | 32.1% | −47.4% |

</details>

### 8.16 GEOD · Geodnet: Cheap-looking trap

Categories on CoinGecko: Gaming (GameFi), Solana Ecosystem, Polygon Ecosystem, Play To Earn. [Website](https://geodnet.com/) · [CoinGecko](https://www.coingecko.com/en/coins/geodnet) · [DefiLlama](https://defillama.com/protocol/geodnet) · [Solana Explorer](https://explorer.solana.com/address/7JA5eZdCzztSfQbJvS8aVVxMFfd81Rs9VvwnocV1mKHu)

| Step | Value | How it is computed |
|---|---:|---|
| Price at build time | $0.1905 | CoinGecko `market_chart`, last point at or before 11 Dec 2026 17:33 UTC |
| Market cap used for the yields | $143.59M | Same chart and time. The board column shows $143.61M from `/coins/markets` |
| Holder revenue, last 90 days | $2.21M | Sum of DefiLlama `dailyHoldersRevenue` after 12 Sep 2026 17:33 UTC up to the build |
| Paid to holders per year | $8.95M | $2.21M × 365/90 |
| Circulating supply 90 days ago | 462.37M | Market cap ÷ price on 12 Sep 2026 |
| Circulating supply now | 753.84M | Market cap ÷ price at build time |
| Net change in supply | 291.47M (+63.04%) | Now minus 90 days ago |
| Net change, valued, per year | $225.16M | 291.47M × $0.1905 × 365/90 |
| Burn share | 100% | From `lib/universe.mjs` |
| Burned per year, added back | $8.95M | 100% × $8.95M |
| New supply per year (dilution) | $234.11M | max(0, $225.16M + $8.95M) |
| Net to holders per year | −$225.16M | $8.95M − $234.11M |
| Headline yield | 6.23% | $8.95M ÷ $143.59M |
| Net yield | **−156.81%** | −$225.16M ÷ $143.59M |
| P/E headline → Ballast | 16.0× → – | Ballast P/E is empty because nothing is left after new supply |
| Share of payouts eaten | 2615.2% | New supply ÷ paid to holders |
| Verdict | **Cheap-looking trap** | net yield −156.81% is 0% or lower while the headline yield 6.23% is 1% or more |

- Geodnet buys GEOD back and sends it to the burn address, so all holder revenue is treated as burned.
- Largest one-day rise in circulating supply inside the window: **61.13% on 2026-10-30**. Steps this size are usually a vesting release and sometimes a change in how CoinGecko classifies supply; the detail sheet shows a warning.
- Still locked: FDV $176.00M is 22.6% above the market cap of $143.61M (max supply 1.000B, total 923.87M, circulating 753.84M).
- Onchain (Solana mainnet, slot 480287482): mint `7JA5eZdCzztSfQbJvS8aVVxMFfd81Rs9VvwnocV1mKHu`, program SPL Token, mint authority **active** (more tokens can still be minted), freeze authority none, onchain supply 302.25M, −67.28% against CoinGecko's total supply. The Solana mint holds less than CoinGecko's total; the rest usually sits on another chain or has not been bridged.
- Twelve months: 13 monthly points with a full 90-day window, from 2025-12-16 to 2026-12-11. Net yield ranged from −160.5% (2026-11-11) to +16.4% (2026-02-14) and was positive at 2 of 13 points. Paid to holders per year went from $5.16M to $8.95M; new supply per year from $69.37M to $236.27M.

<details><summary>GEOD: every monthly point (the data behind the detail chart)</summary>

| Point (00:00 UTC) | Price | Market cap | Paid / yr | New supply / yr | Headline | Net |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.1302 | $57.13M | $5.16M | $69.37M | 9.0% | −112.4% |
| 2026-01-15 | $0.1547 | $49.06M | $6.14M | $6.15M | 12.5% | 0.0% |
| 2026-02-14 | $0.1237 | $39.24M | $6.45M | $0 | 16.4% | +16.4% |
| 2026-03-16 | $0.1341 | $56.41M | $6.83M | $0 | 12.1% | +12.1% |
| 2026-04-15 | $0.1417 | $60.71M | $6.96M | $70.91M | 11.5% | −105.3% |
| 2026-05-15 | $0.1412 | $62.57M | $7.66M | $79.77M | 12.2% | −115.3% |
| 2026-06-14 | $0.2170 | $97.19M | $8.16M | $32.03M | 8.4% | −24.6% |
| 2026-07-14 | $0.2019 | $91.22M | $8.50M | $27.67M | 9.3% | −21.0% |
| 2026-08-13 | $0.1900 | $86.64M | $8.56M | $18.43M | 9.9% | −11.4% |
| 2026-09-12 | $0.2164 | $100.07M | $8.71M | $21.46M | 8.7% | −12.7% |
| 2026-10-12 | $0.2844 | $131.48M | $8.85M | $20.97M | 6.7% | −9.2% |
| 2026-11-11 | $0.2257 | $170.29M | $8.97M | $282.36M | 5.3% | −160.5% |
| 2026-12-11 | $0.1923 | $144.95M | $8.95M | $236.27M | 6.2% | −156.8% |

</details>

---

## 9. The full board, 11 December 2026

These four tables are the stamped snapshot in full. They are generated from `public/data/snapshot.json` (SHA-256 `08ceabc6…249dcf70`), the same file whose hash is stored on Solana devnet, so every figure can be checked against the memo.

**Totals across the 16 tokens:** paid to holders **$402.7M** a year; new supply **$1,213.1M** a year; 4 tokens hold weight, 1 carries a light load, 5 are cheap-looking traps and 6 are adrift; 10 of 16 have a negative net yield.

### 9.1 Ranking

| # | Token | Verdict | Market cap | Paid to holders / yr | New supply / yr | Headline yield | Net yield | P/E headline → Ballast | Share eaten |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | **RAY** Raydium | Holds weight | $308.47M | $23.40M | $1.04M | 7.58% | +7.24% | 13.2× → 13.8× | 4.5% |
| 2 | **JUP** Jupiter | Holds weight | $630.19M | $34.25M | none | 5.42% | +5.42% | 18.5× → 18.5× | 0.0% |
| 3 | **ORCA** Orca | Holds weight | $61.21M | $2.94M | none | 4.78% | +4.78% | 20.9× → 20.9× | 0.0% |
| 4 | **MPLX** Metaplex | Holds weight | $19.47M | $871.5K | $20.6K | 4.48% | +4.38% | 22.3× → 22.8× | 2.4% |
| 5 | **PYTH** Pyth Network | Light load | $326.35M | $7.74M | $867.1K | 2.37% | +2.10% | 42.2× → 47.5× | 11.2% |
| 6 | **CLOUD** Sanctum | Adrift | $24.39M | none | none | 0.00% | 0.00% | – → – | – |
| 7 | **PRCL** Parcl | Adrift | $3.67M | none | $140.1K | 0.00% | −3.81% | – → – | – |
| 8 | **MET** Meteora | Cheap-looking trap | $95.48M | $6.24M | $14.45M | 6.53% | −8.60% | 15.3× → – | 231.7% |
| 9 | **DRIFT** Drift | Adrift | $5.26M | none | $537.9K | 0.00% | −10.21% | – → – | – |
| 10 | **ORE** ORE | Cheap-looking trap | $38.17M | $39.80M | $47.12M | 104.24% | −19.17% | 1.0× → – | 118.4% |
| 11 | **JTO** Jito | Adrift | $86.65M | $711.8K | $20.65M | 0.82% | −22.98% | 121.9× → – | 2900.9% |
| 12 | **RENDER** Render | Adrift | $587.68M | $5.61M | $168.24M | 0.95% | −27.64% | 104.8× → – | 2997.8% |
| 13 | **DBR** deBridge | Cheap-looking trap | $86.22M | $4.66M | $32.35M | 5.41% | −32.11% | 18.5× → – | 693.9% |
| 14 | **KMNO** Kamino | Adrift | $114.57M | none | $51.10M | 0.00% | −44.57% | – → – | – |
| 15 | **PUMP** Pump.fun | Cheap-looking trap | $809.62M | $267.54M | $642.45M | 33.03% | −46.29% | 3.0× → – | 240.1% |
| 16 | **GEOD** Geodnet | Cheap-looking trap | $143.61M | $8.95M | $234.11M | 6.23% | −156.81% | 16.0× → – | 2615.2% |

### 9.2 Supply and onchain facts

| Token | Circulating 90 days ago | Circulating now | Change | Burn share | Burned / yr | Largest 1-day jump | Locked (FDV ÷ mcap − 1) | Onchain supply | Gap vs CoinGecko total | Mint authority | Token program |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **RAY** | 269.74M | 269.96M | +0.08% | 0% | – | 0.05% (2026-09-29) | 105.6% | 555.00M | 0.00% | revoked | SPL Token |
| **JUP** | 3.319B | 3.319B | 0.00% | 0% | – | 0.00% (2026-09-27) | 106.7% | 6.861B | 0.00% | revoked | SPL Token |
| **ORCA** | 60.80M | 60.79M | −0.02% | 0% | – | 0.00% (2026-11-29) | 23.4% | 75.00M | 0.00% | active | SPL Token |
| **MPLX** | 470.50M | 470.62M | +0.03% | 0% | – | 0.46% (2026-10-20) | 112.5% | 999.98M | 0.00% | active | SPL Token |
| **PYTH** | 7.875B | 7.880B | +0.07% | 0% | – | 0.07% (2026-12-11) | 27.0% | 10.000B | 0.00% | revoked | SPL Token |
| **CLOUD** | 609.57M | 488.14M | −19.92% | 0% | – | 17.58% (2026-10-12) | 49.5% | 729.96M | 0.00% | revoked | SPL Token |
| **PRCL** | 904.70M | 913.27M | +0.95% | 0% | – | 0.32% (2026-10-17) | 9.5% | 999.99M | 0.00% | active | SPL Token |
| **MET** | 550.90M | 572.25M | +3.87% | 0% | – | 0.87% (2026-09-26) | 74.3% | 997.72M | 0.00% | revoked | SPL Token |
| **DRIFT** | 715.23M | 733.70M | +2.58% | 0% | – | 2.35% (2026-10-20) | 36.2% | 1000.00M | 0.00% | revoked | SPL Token |
| **ORE** | 490.5K | 529.2K | +7.87% | 90% | $35.82M | 0.19% (2026-10-13) | 0.0% | 529.2K | +0.01% | active | SPL Token |
| **JTO** | 520.05M | 552.48M | +6.24% | 0% | – | 0.09% (2026-10-03) | 81.1% | 985.84M | −1.42% | revoked | SPL Token |
| **RENDER** | 518.78M | 556.72M | +7.31% | 100% | $5.61M | 4.30% (2026-11-12) | 1.0% | 487.39M | −13.33% | active | SPL Token |
| **DBR** | 5.929B | 6.533B | +10.20% | 0% | – | 10.18% (2026-10-20) | 53.1% | 10.000B | 0.00% | revoked | SPL Token |
| **KMNO** | 5.510B | 6.190B | +12.35% | 0% | – | 0.14% (2026-09-14) | 61.4% | 10.000B | 0.00% | revoked | SPL Token |
| **PUMP** | 281.321B | 349.725B | +24.32% | 0% | – | 36.68% (2026-11-20) | 133.8% | 817.573B | 0.00% | revoked | Token-2022 |
| **GEOD** | 462.37M | 753.84M | +63.04% | 100% | $8.95M | 61.13% (2026-10-30) | 22.6% | 302.25M | −67.28% | active | SPL Token |

"Largest 1-day jump" is the biggest day-over-day rise in implied circulating supply inside the 90-day window. "Locked" is how much larger the fully diluted value is than the market cap. "Gap vs CoinGecko total" compares the supply held by the Solana mint with CoinGecko's total supply across all chains. The Solana mints of RENDER (−13.33%), GEOD (−67.28%) and JTO (−1.42%) hold less than CoinGecko's total, which usually means part of the supply sits on another chain or has not been bridged.

### 9.3 Market facts from CoinGecko

| Token | CoinGecko id | DefiLlama slug | Price | Market cap | FDV | Circulating | Total supply | Max supply | 30 days | 1 year |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **RAY** | `raydium` | `raydium` | $1.1400 | $308.47M | $634.15M | 269.96M | 555.00M | 555.00M | −30.8% | +4.6% |
| **JUP** | `jupiter-exchange-solana` | `jupiter` | $0.1899 | $630.19M | 1.30B | 3.319B | 6.861B | 10.000B | −28.4% | −10.7% |
| **ORCA** | `orca` | `orca` | $1.0070 | $61.21M | $75.50M | 60.80M | 75.00M | 100.00M | −21.2% | −13.7% |
| **MPLX** | `metaplex` | `metaplex` | $0.04137 | $19.47M | $41.37M | 470.62M | 1.000B | 1.000B | −44.2% | −48.9% |
| **PYTH** | `pyth-network` | `pyth` | $0.04144 | $326.35M | $414.42M | 7.875B | 10.000B | 10.000B | −38.9% | −34.7% |
| **CLOUD** | `sanctum-2` | `sanctum` | $0.04996 | $24.39M | $36.47M | 488.16M | 729.96M | 1.000B | +11.1% | −45.1% |
| **PRCL** | `parcl` | `parcl` | $0.004020 | $3.67M | $4.02M | 913.27M | 999.99M | 1.000B | −30.0% | −84.1% |
| **MET** | `meteora` | `meteora` | $0.1668 | $95.48M | $166.38M | 572.54M | 997.72M | 1.000B | −44.5% | −37.7% |
| **DRIFT** | `drift-protocol` | `drift` | $0.007168 | $5.26M | $7.17M | 734.09M | 1.000B | 1.000B | −39.9% | −96.5% |
| **ORE** | `ore` | `ore-protocol` | $72.1300 | $38.17M | $38.17M | 529.2K | 529.2K | 3.00M | −29.4% | −16.1% |
| **JTO** | `jito-governance-token` | `jito` | $0.1569 | $86.65M | $156.89M | 552.30M | 1.000B | – | −54.2% | −60.9% |
| **RENDER** | `render-token` | `render-network-bme` | $1.0560 | $587.68M | $593.73M | 556.63M | 562.36M | 644.17M | −34.3% | −33.5% |
| **DBR** | `debridge` | `debridge` | $0.01320 | $86.22M | $131.99M | 6.532B | 10.000B | 10.000B | +3.5% | −41.8% |
| **KMNO** | `kamino` | `kamino` | $0.01849 | $114.57M | $184.93M | 6.195B | 10.000B | 10.000B | −43.4% | −70.4% |
| **PUMP** | `pump-fun` | `pump` | $0.002315 | $809.62M | 1.89B | 349.725B | 817.585B | 1000.000B | −36.1% | −16.6% |
| **GEOD** | `geodnet` | `geodnet` | $0.1905 | $143.61M | $176.00M | 753.84M | 923.87M | 1.000B | −17.2% | +28.5% |

### 9.4 Mint addresses

| Token | Mint on Solana mainnet | Read at slot | Freeze authority |
|---|---|---|---|
| **RAY** | `4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R` | 480287435 | none |
| **JUP** | `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` | 480287423 | none |
| **ORCA** | `orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE` | 480287465 | none |
| **MPLX** | `METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m` | 480287498 | none |
| **PYTH** | `HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3` | 480287443 | none |
| **CLOUD** | `CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu` | 480287523 | none |
| **PRCL** | `4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs` | 480287535 | none |
| **MET** | `METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL` | 480287461 | none |
| **DRIFT** | `DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7` | 480287509 | none |
| **ORE** | `oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp` | 480287431 | none |
| **JTO** | `jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL` | 480287475 | none |
| **RENDER** | `rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof` | 480287452 | set |
| **DBR** | `DBRiDgJAMsM95moTzJs7M9LnkGErpbv9v6CUR1DXnUu5` | 480287489 | none |
| **KMNO** | `KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS` | 480287503 | none |
| **PUMP** | `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn` | 480287418 | none |
| **GEOD** | `7JA5eZdCzztSfQbJvS8aVVxMFfd81Rs9VvwnocV1mKHu` | 480287482 | none |

Mint addresses come from CoinGecko's coin detail (`detail_platforms.solana.contract_address`) and were then read on Solana mainnet at the slots shown. PUMP is a Token-2022 mint; the other fifteen use the original SPL Token program.

### 9.5 The live board

The page shows the stamped snapshot first and then replaces it with live numbers from `/api/snapshot` when that route answers. On 12 December 2026 at 10:04 UTC the live board had the same order from top to bottom, with small moves: RAY +7.11%, JUP +5.31%, ORCA +4.70%, MPLX +4.27%, PYTH +2.38%, CLOUD 0.00%, PRCL −3.78%, MET −8.66%, DRIFT −10.42%, ORE −19.06%, JTO −22.56%, RENDER −27.58%, DBR −32.15%, KMNO −44.39%, PUMP −44.64%, GEOD −156.77%. The stamp proves what was published at 17:33 UTC on 11 December; the live board shows today.

---

## 10. How CoinGecko API is used

CoinGecko is Ballast's core data source. Every market cap, price, supply figure, history point and mint address on the board comes from the CoinGecko Pro API (`https://pro-api.coingecko.com/api/v3`), and CoinGecko's onchain endpoint is what lets a visitor check any Solana token by its mint address.

### 10.1 Endpoints

| Endpoint | Called by | Parameters | Fields Ballast reads |
|---|---|---|---|
| `GET /coins/markets` | `scripts/build-data.mjs` (once for all 16), `/api/snapshot` (once per refresh), `/api/check` (once per token checked) | `vs_currency=usd`, `ids=<16 ids>`, `per_page=250`, `price_change_percentage=24h,30d,1y` | `id`, `name`, `symbol`, `image`, `current_price`, `market_cap`, `fully_diluted_valuation`, `circulating_supply`, `total_supply`, `max_supply`, `price_change_percentage_30d_in_currency`, `price_change_percentage_1y_in_currency` |
| `GET /coins/{id}/market_chart` | build (16 calls, `days=730`), `/api/snapshot` (16 calls, `days=500`), `/api/check` (1 call, `days=200`) | `vs_currency=usd`, `interval=daily` | `prices`, `market_caps` |
| `GET /coins/{id}` | build only (16 calls) | `localization=false`, `tickers=false`, `market_data=false`, `community_data=false`, `developer_data=false`, `sparkline=false` | `detail_platforms.solana.contract_address` (the mint), `platforms.solana` (fallback), `categories`, `links.homepage[0]` |
| `GET /onchain/networks/solana/tokens/{mint}` | `/api/check` (1 call per token checked) | none | `data.attributes.coingecko_coin_id`, `name`, `symbol`, `image_url` |

### 10.2 What each part of the page gets from CoinGecko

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

### 10.3 Call budget

| Job | CoinGecko calls | How often |
|---|---:|---|
| `npm run data` (full rebuild) | **33**: 1 markets + 16 charts + 16 coin details (the script prints the count) | By hand, before each stamp |
| `/api/snapshot` | 17: 1 markets + 16 charts | At most once an hour per edge cache (`s-maxage=3600`); between refreshes the cached answer is served, and for up to a day a stale answer is served while a new one is fetched (`stale-while-revalidate=86400`) |
| `/api/check` | 3: 1 onchain lookup + 1 markets + 1 chart (1 when the mint is not listed) | Once per mint per 15 minutes (`s-maxage=900`; 10 minutes for "not listed") |
| `/api/wallet` | 0 (prices come from the board already loaded) | – |

### 10.4 Authentication and key handling

- The key is read from the `COINGECKO_API_KEY` environment variable on the server (Vercel project settings in production, `.env` locally). `.env` is listed in `.gitignore`; `.env.example` holds only empty names.
- Requests send the key in the `x-cg-pro-api-key` header, never in the URL. As a second guard, error messages strip any `x_cg_pro_api_key=` query parameter before they are thrown.
- Only server code calls CoinGecko (`lib/sources.mjs`, `api/check.js`). The browser bundle contains no key and never calls CoinGecko directly.
- Without a key, `cgClient()` throws "COINGECKO_API_KEY missing"; the page then keeps showing the stamped snapshot.

### 10.5 Errors and retries

`getJSON()` in `lib/sources.mjs` makes up to four attempts. When CoinGecko answers 429 (rate limit) or a 5xx error, or when the network fails, it waits 600 ms × n² before attempt n + 1 (0.6 s, 2.4 s, 5.4 s). Any other 4xx answer (for example 404 for an unknown coin) stops at once, because asking again will not help. `tests/sources.test.mjs` checks both behaviours with a stubbed `fetch`. The API routes turn a final failure into HTTP 502 with the error text; the page treats that as "keep the saved snapshot".

### 10.6 Attribution

The footer of every page reads "Market data by CoinGecko" next to CoinGecko's logo (`public/coingecko.png`) and links to https://www.coingecko.com/en/api. Each token's detail sheet links to its CoinGecko page. This README credits CoinGecko in chapters 10 and 31.

### 10.7 Why CoinGecko fits this job

- **One consistent series.** Price and market cap for every day of the last two years, from one source, so circulating supply (market cap ÷ price) is consistent from the first day of the backtest to today.
- **Supply fields in one call.** Circulating, total and max supply plus FDV for all 16 tokens in a single `/coins/markets` request.
- **Solana mint addresses.** The coin detail maps each coin to its Solana mint, which Ballast then reads onchain.
- **Onchain lookup.** `/onchain/networks/solana/tokens/{mint}` turns any mint a visitor pastes into a CoinGecko coin, which is what makes the token check work beyond the 16 tokens on the board.

---

## 11. How Solana is used

Ballast uses Solana in three ways: it reads mint accounts on mainnet, it reads wallet balances on mainnet, and it stamps every published data set on devnet so the numbers can be verified later. It never asks a visitor to sign anything.

### 11.1 Mint accounts (mainnet)

At build time and for every token check, `solanaMint()` in `lib/sources.mjs` sends `getAccountInfo` with `encoding: "jsonParsed"` and `commitment: "confirmed"` to a mainnet RPC (`SOLANA_RPC_URL`, default `https://api.mainnet-beta.solana.com`). From the parsed mint it keeps:

| Field | Used for |
|---|---|
| `supply` and `decimals` | Onchain supply, compared with CoinGecko's total supply |
| `mintAuthority` | "Active" (more tokens can be minted) or "revoked" (supply capped onchain) |
| `freezeAuthority` | Shown in the mint table (only RENDER has one set) |
| account `owner` | Which token program the mint belongs to (SPL Token or Token-2022) |
| `context.slot` | The slot at which the read happened, published with the data |

### 11.2 Wallet balances (mainnet)

`/api/wallet?owner=<address>` calls `getTokenAccountsByOwner` twice, once for each token program:

| Program | Id |
|---|---|
| SPL Token | `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA` |
| Token-2022 | `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb` |

Both calls are needed: PUMP is a Token-2022 mint, so a wallet reader that only asked the original program would miss it. The route keeps the token accounts whose mint is on the board, adds up several accounts of the same mint, drops zero balances and returns `{ sym, mint, amount }` for each. The page then multiplies by the current price and combines the net yields. A test (`tests/wallet.test.mjs`) checks that both program ids are valid 32-byte public keys and match the official ones.

### 11.3 Wallet connection

- The page uses the official Solana wallet adapter (`@solana/wallet-adapter-react`) with Phantom, Solflare, Coinbase Wallet, Trust and Ledger adapters, plus every wallet that registers itself through the Wallet Standard.
- The connection provider points at mainnet (`https://api.mainnet-beta.solana.com`) because balances live there.
- Ballast reads only the public key. The code calls no signing method (`signMessage`, `signTransaction`, `sendTransaction`), so a connected wallet is never asked to approve anything beyond the connection itself.
- `autoConnect` reconnects a wallet the visitor connected before. "Disconnect" in the address menu ends it.

### 11.4 The devnet stamp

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

![The stamp transaction on Solana Explorer (devnet)](docs/screenshots/devnet-stamp.png)

### 11.5 Verify the stamp yourself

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

### 11.6 Why devnet for the stamp

A stamp only needs to be public, ordered in time and impossible to edit afterwards. Devnet gives all three without spending real money, and anyone can read it with the public RPC. Devnet can in rare cases be reset; the stamp's details are therefore also kept in `public/data/attest.json` and in this repository's history, and the hashes can always be recomputed from the files.

---

## 12. How DefiLlama is used

DefiLlama supplies the one number CoinGecko does not publish: how much money a protocol sends to its token holders.

| Call | Where | What Ballast reads |
|---|---|---|
| `GET https://api.llama.fi/summary/fees/{slug}?dataType=dailyHoldersRevenue` | build, `/api/snapshot`, `/api/check` | `totalDataChart`: `[unixSeconds, usd]` per day, turned into `[ms, usd]` |
| `GET https://api.llama.fi/overview/fees/solana?dataType=dailyHoldersRevenue&excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true` | build only | Every Solana protocol with holder revenue in the past year |
| `GET https://api.llama.fi/summary/fees/{slug}?dataType=dailyHoldersRevenue&excludeTotalDataChart=true` | build only | `gecko_id` of each of those protocols |

**Holder revenue** is DefiLlama's name for the part of a protocol's revenue that reaches token holders: buybacks, burns and distributions to stakers. Ballast takes it as published; the protocols' own methodologies are listed on each DefiLlama protocol page.

**The slug map.** The build turns the overview into `public/data/llama-map.json`: CoinGecko coin id → DefiLlama slug, for every Solana protocol that paid holders in the past year plus the 16 board tokens (55 entries in the current file). When a visitor checks a mint, `/api/check` finds the coin id through CoinGecko and then the slug through this map. A token whose protocol is not in the map is treated as paying holders nothing, and the result card says so.

No key is needed. The per-protocol revenue calls use the same retry rules as CoinGecko calls (chapter 10.5); the two build-only map calls run once and skip a protocol that fails.

---

## 13. Architecture

### 13.1 Components

```mermaid
flowchart LR
  subgraph Browser
    UI["React app: board, hero, wallet, check, backtest, verify"]
    W["Wallet extension: Phantom, Solflare, Coinbase, Trust, Ledger"]
  end
  subgraph Vercel
    S["Static files: index.html, data/*.json, i18n/*.json"]
    A1["api/snapshot"]
    A2["api/check"]
    A3["api/wallet"]
    A4["api/locale"]
  end
  CG[("CoinGecko Pro API")]
  DL[("DefiLlama API")]
  SM[("Solana mainnet RPC")]
  SD[("Solana devnet RPC")]
  UI --> S
  UI --> A1 & A2 & A3 & A4
  UI -- "getTransaction (Verify now)" --> SD
  W -- "public key only" --> UI
  A1 --> CG & DL
  A2 --> CG & DL & SM
  A3 --> SM
```

```mermaid
flowchart LR
  B["npm run data (scripts/build-data.mjs)"] -- "snapshot.json, backtest.json, llama-map.json" --> P["public/data"]
  P --> T["npm run attest (scripts/attest.mjs)"]
  T -- "Memo transaction" --> SD[("Solana devnet")]
  T -- "attest.json" --> P
  L["npm run i18n (scripts/translate.mjs)"] -- "247 files" --> I["public/i18n"]
```

### 13.2 What happens when the page loads

1. The browser loads `index.html`. A small inline script applies the saved theme before anything is drawn, so there is no flash of the wrong theme.
2. The app picks a starting language (chapter 17) and, if it is not English or Indonesian, fetches `/i18n/<code>.json`.
3. In parallel it fetches `/data/snapshot.json`, `/data/backtest.json` and `/data/attest.json` (static, fast) and `/api/snapshot` (live, slower).
4. The saved snapshot fills the page as soon as it arrives. When the live answer arrives with rows, it replaces the snapshot and the board's source note switches to "Live from CoinGecko". If the live route fails, nothing changes for the visitor.
5. If no language was chosen, the app asks `/api/locale` for the visitor's country and switches language once if the country calls for it.
6. The wallet adapter reconnects a previously connected wallet, and the wallet section reads its balances.

### 13.3 Code organisation

| Layer | Files | Rule |
|---|---|---|
| Math | `lib/engine.mjs` | Pure functions, no network, no dates read from the clock. Tested directly |
| Row building | `lib/compute.mjs` | Joins market data, chart, revenue and onchain facts into one board row; shared by build and live routes |
| Data sources | `lib/sources.mjs` | The only place that talks to CoinGecko (board), DefiLlama and Solana mint accounts |
| Token list | `lib/universe.mjs` | 16 tokens: symbol, name, DefiLlama slug, CoinGecko id, burn share |
| Server routes | `api/*.js` | Thin wrappers: read query, call `lib/`, answer JSON with a cache header |
| Front end | `src/*.tsx` | React 19 components; no data math beyond formatting and the wallet blend |
| Scripts | `scripts/*.mjs` | Data build, devnet stamp, machine translation |

The local dev server mounts the same `api/*.js` files through a small Vite plugin (`vite.config.ts`), so `npm run dev` behaves like production.

---

## 14. API reference

All routes answer JSON (`content-type: application/json; charset=utf-8`) and accept `GET`. Base URL in production: `https://ballast-yield.vercel.app`. Addresses are checked against base58 with 32 to 44 characters before any network call.

### 14.1 `GET /api/snapshot`

The live board: fresh CoinGecko markets and charts and DefiLlama revenue, recomputed with the same engine. Mint addresses, onchain checks, categories and homepages are copied from the stamped snapshot (they change rarely and cost extra calls).

| | |
|---|---|
| Parameters | none |
| Cache | `public, s-maxage=3600, stale-while-revalidate=86400` |
| 200 | `{ generatedAt, windowDays: 90, live: true, rows: Row[] }`, rows sorted by net yield, best first |
| 502 | `{ error: "<message>" }` when CoinGecko or DefiLlama fails after retries |

Real answer (12 December 2026; the first row is shortened, the omitted fields are marked "..."):

```json
{
  "generatedAt": "2026-12-12T10:04:22.452Z",
  "windowDays": 90,
  "live": true,
  "rows": [
    { "sym": "RAY", "name": "Raydium", "verdict": "ballast",
      "metrics": { "price": 1.1282739285752377, "mcap": 304656280.7746721,
                   "holderRevenue": 22952931.72222222, "dilution": 1286034.7246084353, "net": 21666896.997613784,
                   "headlineYield": 0.07534041859848778, "netYield": 0.07111915415798999, "...": "..." },
      "...": "..." }
  ]
}
```

### 14.2 `GET /api/check?mint=<address>`

Any Solana token: CoinGecko onchain lookup, then market data and 200 days of history, then DefiLlama holder revenue through the slug map, then the same math. The mint is also read on Solana mainnet.

| | |
|---|---|
| `mint` | Base58 mint address (required) |
| Cache | `public, s-maxage=900` for a result; `public, s-maxage=600` for "not found" |
| 200, found | `{ found: true, name, symbol, image, cg, llama, burn, mcap, metrics, verdict, onchain: { mintAuthority, supply } }` |
| 200, not listed | `{ found: false, onchain }`, or `{ found: false, name, symbol, onchain }` when CoinGecko knows the token but has no coin page for it |
| 400 | `{ error: "invalid mint" }` |
| 502 | `{ error: "<message>" }` |

Real answer for Jupiter (`JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, 12 December 2026):

```json
{
  "found": true, "name": "Jupiter", "symbol": "JUP", "cg": "jupiter-exchange-solana", "llama": "jupiter", "burn": 0,
  "mcap": 639271560,
  "metrics": {
    "price": 0.192655288018447, "mcap": 639249287.732415,
    "supplyNow": 3318098840.2000465, "supplyThen": 3319369204.37, "supplyGrowth": -0.00038271252510291287,
    "holderRevenue": 33984655.222222224, "burned": 0, "dilution": 0, "net": 33984655.222222224,
    "headlineYield": 0.053163383791595166, "netYield": 0.053163383791595166,
    "headlinePE": 18.809938884253157, "ballastPE": 18.809938884253157
  },
  "verdict": "ballast",
  "onchain": { "mintAuthority": null, "supply": 6861485326.506476 }
}
```

Two more real answers from the same day: Wormhole (`85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ`) returned `verdict: "adrift"`, net yield −28.3%, no DefiLlama slug; Wrapped SOL (`So11111111111111111111111111111111111111112`) returned `verdict: "adrift"` with net yield −41.3%. Wrapped SOL is a useful reminder of what the metric is for: no protocol pays SOL holders out of revenue, and CoinGecko's circulating figure for the wrapped token changes as SOL is wrapped and unwrapped. The metric is built for protocol tokens that pay holders.

### 14.3 `GET /api/wallet?owner=<address>`

| | |
|---|---|
| `owner` | Base58 wallet address (required) |
| Cache | `public, s-maxage=60` |
| 200 | `{ owner, holdings: [{ sym, mint, amount }] }`, tracked tokens with a balance above zero |
| 400 | `{ error: "invalid owner" }` |
| 502 | `{ error: "<message>" }`, for example when the public RPC rate-limits |

Real answer for the public address `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` (12 December 2026, amounts rounded here):

```json
{
  "owner": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  "holdings": [
    { "sym": "JTO", "mint": "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", "amount": 17000013.9 },
    { "sym": "KMNO", "mint": "KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS", "amount": 70000000 },
    { "sym": "MET", "mint": "METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL", "amount": 10000000 },
    { "sym": "RENDER", "mint": "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof", "amount": 26440679.868 },
    { "sym": "ORCA", "mint": "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE", "amount": 500000 },
    { "sym": "PYTH", "mint": "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", "amount": 240000000 },
    { "sym": "JUP", "mint": "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", "amount": 60000000 },
    { "sym": "RAY", "mint": "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", "amount": 16000000 },
    { "sym": "PUMP", "mint": "pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn", "amount": 13000000000 }
  ]
}
```

What the page makes of it, at snapshot prices:

| Token | Amount | Value at snapshot price | Weight | Net yield | Contribution | Verdict |
|---|---:|---:|---:|---:|---:|---:|
| **PUMP** | 13.000B | $30.10M | 29.0% | −46.29% | −13.43% | Cheap-looking trap |
| **RENDER** | 26.44M | $27.92M | 26.9% | −27.64% | −7.44% | Adrift |
| **RAY** | 16.00M | $18.24M | 17.6% | +7.24% | +1.27% | Holds weight |
| **JUP** | 60.00M | $11.39M | 11.0% | +5.42% | +0.59% | Holds weight |
| **PYTH** | 240.00M | $9.95M | 9.6% | +2.10% | +0.20% | Light load |
| **JTO** | 17.00M | $2.67M | 2.6% | −22.98% | −0.59% | Adrift |
| **MET** | 10.00M | $1.67M | 1.6% | −8.60% | −0.14% | Cheap-looking trap |
| **KMNO** | 70.00M | $1.29M | 1.2% | −44.57% | −0.56% | Adrift |
| **ORCA** | 500.0K | $503.5K | 0.5% | +4.78% | +0.02% | Holds weight |
| **Total** |  | **$103.73M** | 100% | **−20.06%** | **−20.06%** |  |

### 14.4 `GET /api/locale`

| | |
|---|---|
| Parameters | none |
| Cache | `private, no-store` |
| 200 | `{ country: "US" }`: the two-letter code from Vercel's `x-vercel-ip-country` header, or `{ country: null }` when there is none (local development) |

The route never reads, stores or returns an IP address. It only passes on the country code that Vercel's edge already attached to the request.

### 14.5 Static files

| Path | Content |
|---|---|
| `/data/snapshot.json` | The stamped board (chapter 15.1) |
| `/data/backtest.json` | The stamped backtest (chapter 15.2) |
| `/data/attest.json` | The devnet stamp record (chapter 15.3) |
| `/data/llama-map.json` | CoinGecko id → DefiLlama slug (chapter 12) |
| `/i18n/<code>.json` | One machine translation per language (chapter 17) |
| `/og.png` | Social preview image, 1200 × 630 |

---

## 15. Data files and their schema

### 15.1 `public/data/snapshot.json`

Top level: `generatedAt` (ISO time), `windowDays` (90), `sources` (three strings naming the APIs), `rows` (16 rows, sorted by net yield), `sha256` (hash of the document without this field).

One row:

| Field | Type | Meaning |
|---|---|---|
| `sym`, `name` | string | Symbol and display name |
| `cg`, `llama` | string | CoinGecko id and DefiLlama slug |
| `burn` | number | Burn share, 0 to 1 |
| `image` | string | Logo URL from CoinGecko |
| `price`, `mcap`, `fdv` | number | From `/coins/markets` |
| `circulating`, `totalSupply`, `maxSupply` | number or null | From `/coins/markets` |
| `change30d`, `change1y` | number | Price change in percent (CoinGecko's unit) |
| `overhang` | number | FDV ÷ market cap − 1 |
| `metrics` | object or null | Output of `metricsAt()`: `price`, `mcap`, `supplyNow`, `supplyThen`, `supplyGrowth`, `holderRevenue`, `burned`, `dilution`, `net`, `headlineYield`, `netYield`, `headlinePE`, `ballastPE` |
| `verdict` | string | `ballast`, `light`, `trap`, `adrift` or `unknown` |
| `eaten` | number or null | Dilution ÷ holder revenue |
| `supplyJump` | object | `{ jump, at }`: largest one-day rise inside the window and its date |
| `history` | array | Up to 13 points: `{ t, price, mcap, holderRevenue, dilution, netYield, headlineYield }` |
| `mint` | string or null | Solana mint address |
| `onchain` | object or null | `{ supply, mintAuthority, freezeAuthority, program, slot, supplyGapVsCoinGecko }` |
| `categories` | string[] | Up to four CoinGecko categories |
| `homepage` | string or null | First homepage link from CoinGecko |

Size: 58,972 bytes. All money fields are in USD; all shares are fractions (0.0724 = 7.24%), except `change30d` and `change1y`, which keep CoinGecko's percent unit.

### 15.2 `public/data/backtest.json`

| Key | Test | Shape |
|---|---|---|
| `net` | Rank by net yield, top third against bottom third, 30-day steps, 30-day holds | `{ key, stepDays, holdDays, periods: [{ date, n, top[], bottom[], topRet, bottomRet, allRet }], summary: { periods, meanSpread, tStat, hitRate, growthTop, growthBottom, growthAll } }` |
| `headline` | Same, ranked by headline yield | Same |
| `split90` | Positive net yield against zero or negative, 30-day steps, 90-day holds (overlapping) | `{ stepDays, holdDays, overlapping, periods: [{ date, pos[], neg[], posRet, negRet }], summary: { periods, posMean, negMean, meanDiff, tStat, hitRate } }` |
| `split90Clean` | Same split, 90-day steps, 90-day holds (no overlap) | Same |
| `split30` | Same split, 30-day steps, 30-day holds | Same |

Plus `generatedAt`, equal to the snapshot's. Size: 17,158 bytes.

### 15.3 `public/data/attest.json`

`cluster`, `signature`, `slot`, `memo`, `snapshotSha256`, `backtestSha256`, `snapshotAt`, `signer`, `stampedAt`. Written by `scripts/attest.mjs` after the transaction is confirmed.

### 15.4 `public/data/llama-map.json`

A flat object: `{ "<coingecko id>": "<defillama slug>", ... }`, 55 entries.

### 15.5 `public/i18n/<code>.json` and `src/i18n/machine-list.json`

Each translation file is `{ code, name, t }`, where `t` maps a dotted key of the English dictionary (for example `board.title` or `hero.hook`) to the translated text. Templates keep numbered holes such as `{0}`; a translation whose holes do not match the English ones falls back to English for that string. `machine-list.json` lists the 247 machine-translated languages as `{ code, name }`, sorted by English name.

---

## 16. The backtest, in full

### 16.1 Question

If a reader had used net yield to choose tokens in the past, would it have helped? A backtest cannot prove that, but it can show whether the data contradict it. Ballast publishes the test with its weak spots, because a small, honest result is more useful than a large, fragile one.

### 16.2 Design

- **Walk-forward.** At each start date `t`, every token's metrics are computed with data up to `t` only (`metricsAt(t, …)`), exactly as the live board would have shown them that day.
- **Start.** The first start date is the later of two days: the day on which at least six tokens have 91 days of holder revenue history, and 609 days before the build (the charts reach 730 days back, so every start date has its full 90-day window of prices behind it). On the stamped data that is 11 April 2025. Start dates then step forward by 30 days (90 days for the clean split) as long as the holding period ends before the build.
- **Forward return.** Price at `t + hold days` ÷ price at `t` − 1, equal weight inside each group.
- **Tercile test** (`net`, `headline`): sort by the score, take the top third and the bottom third (`floor(n / 3)` tokens each), record the gap. Needs at least six tokens with metrics.
- **Split test** (`split90`, `split90Clean`, `split30`): positive net yield against zero or negative net yield. Needs at least one token in each group.
- **Statistics.** Mean gap, t-statistic = mean ÷ (standard deviation ÷ √periods), hit rate = share of periods with a positive gap, and the growth of $1 when each period's return is compounded.

### 16.3 Summary

| Test (key in backtest.json) | Periods | Mean gap | t-stat | Hit rate | Growth of $1 top / bottom / all, or mean move pos / neg |
|---|---:|---:|---:|---:|---:|
| `net` (30/30) | 20 | +0.22% | 0.05 | 65% | 0.712 / 0.834 / 0.635 |
| `headline` (30/30) | 20 | +2.77% | 0.69 | 55% | 0.945 / 0.458 / 0.635 |
| `split90` (30/90, overlapping) | 17 | +7.53% | 1.23 | 59% | +1.8% / −5.8% |
| `split90Clean` (90/90) | 5 | +3.39% | 0.28 | 40% | +7.9% / +4.5% |
| `split30` (30/30) | 19 | +2.65% | 0.76 | 58% | −0.8% / −3.4% |

### 16.4 How to read it

- **The 90-day split is the headline result and it is weak.** Tokens with a positive net yield moved +1.8% on average over the next 90 days; the rest moved −5.8%. The gap of 7.5 points was positive at 10 of 17 start dates (59%). With a t-statistic of 1.23, chance cannot be ruled out, and because a new 90-day window starts every 30 days, neighbouring periods share two thirds of their days, which makes the t-statistic look stronger than it is.
- **The clean version is weaker still.** With non-overlapping 90-day windows only 5 periods remain; the gap is +3.4 points with t = 0.28 and a hit rate of 40%.
- **Ranking by net yield does not sort winners from losers.** The top third against the bottom third, 30 days at a time, shows a mean gap of +0.22% with t = 0.05. Compounded over 20 periods, $1 in the top third became $0.712 and $1 in the bottom third became $0.834; $1 spread over all tokens became $0.635.
- **Ranking by headline yield is not better.** Gap +2.77%, t = 0.69.
- **Survivorship.** The 16 tokens were chosen in December 2026 among tokens that still exist and still pay holders or are large. Tokens that died earlier are not in the sample.
- **What it supports.** Net yield is an accounting fact about the past 90 days. The backtest shows no reliable trading edge from it; it also shows nothing that contradicts the idea that dilution matters to holders. Ballast presents it as a measurement, not a signal.

### 16.5 Every period: positive net yield against the rest, 90-day holds (`split90`)

| Start | Positive net yield: mean move | Zero or negative: mean move | Gap | Positive group | Zero or negative group |
|---|---:|---:|---:|---:|---:|
| 2025-05-11 | −9.2% | −15.2% | +6.0% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-06-10 | +6.2% | +10.1% | −3.9% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-07-10 | +4.5% | +29.2% | −24.8% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-08-09 | −55.3% | −21.7% | −33.6% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-09-08 | −58.8% | −32.7% | −26.1% | RAY, ORCA, MPLX | JUP, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | −58.2% | −43.5% | −14.7% | RAY, ORCA, MPLX | JUP, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-11-07 | −44.7% | −45.3% | +0.6% | PUMP, RAY, RENDER, ORCA, MPLX | JUP, PYTH, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-12-07 | −38.3% | −36.5% | −1.8% | PUMP, JUP, RAY, PYTH, ORCA, MPLX | RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | −33.3% | −51.5% | +18.3% | PUMP, JUP, RAY, PYTH, ORCA, GEOD, MPLX | RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-02-05 | +7.2% | −18.7% | +26.0% | PUMP, JUP, ORE, RAY, MET, ORCA, GEOD, MPLX | PYTH, RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-03-07 | +8.8% | −12.0% | +20.8% | PUMP, RAY, RENDER, ORCA, GEOD, MPLX | JUP, ORE, PYTH, MET, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | +24.0% | +29.2% | −5.2% | PUMP, RAY, PYTH, ORCA, MPLX | JUP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-05-06 | −8.4% | −11.0% | +2.6% | PUMP, RAY, PYTH, MPLX | JUP, ORE, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-06-05 | +61.7% | +16.9% | +44.8% | PUMP, JUP, RAY, MPLX | ORE, PYTH, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | +102.3% | +58.9% | +43.3% | PUMP, JUP, RAY, ORCA, MPLX | ORE, PYTH, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-08-04 | +96.3% | +48.3% | +48.0% | JUP, RAY, MET, ORCA, MPLX | PUMP, ORE, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-09-03 | +25.4% | −2.4% | +27.8% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |

### 16.6 Every period: the same split without overlap (`split90Clean`)

| Start | Positive net yield: mean move | Zero or negative: mean move | Gap | Positive group | Zero or negative group |
|---|---:|---:|---:|---:|---:|
| 2025-07-10 | +4.5% | +29.2% | −24.8% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | −58.2% | −43.5% | −14.7% | RAY, ORCA, MPLX | JUP, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | −33.3% | −51.5% | +18.3% | PUMP, JUP, RAY, PYTH, ORCA, GEOD, MPLX | RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | +24.0% | +29.2% | −5.2% | PUMP, RAY, PYTH, ORCA, MPLX | JUP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | +102.3% | +58.9% | +43.3% | PUMP, JUP, RAY, ORCA, MPLX | ORE, PYTH, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |

### 16.7 Every period: the same split, 30-day holds (`split30`)

| Start | Positive net yield: mean move | Zero or negative: mean move | Gap | Positive group | Zero or negative group |
|---|---:|---:|---:|---:|---:|
| 2025-05-11 | −21.5% | −19.2% | −2.3% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-06-10 | −8.1% | +2.2% | −10.3% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-07-10 | +3.0% | +11.3% | −8.3% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-08-09 | +11.9% | −0.2% | +12.1% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-09-08 | −8.1% | +17.6% | −25.6% | RAY, ORCA, MPLX | JUP, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | −42.4% | −32.3% | −10.1% | RAY, ORCA, MPLX | JUP, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-11-07 | −20.2% | −21.2% | +1.0% | PUMP, RAY, RENDER, ORCA, MPLX | JUP, PYTH, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-12-07 | −7.6% | +7.0% | −14.7% | PUMP, JUP, RAY, PYTH, ORCA, MPLX | RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | −26.6% | −36.2% | +9.6% | PUMP, JUP, RAY, PYTH, ORCA, GEOD, MPLX | RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-02-05 | −8.4% | −9.9% | +1.5% | PUMP, JUP, ORE, RAY, MET, ORCA, GEOD, MPLX | PYTH, RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-03-07 | +7.2% | −23.2% | +30.4% | PUMP, RAY, RENDER, ORCA, GEOD, MPLX | JUP, ORE, PYTH, MET, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | +29.1% | +14.1% | +15.0% | PUMP, RAY, PYTH, ORCA, MPLX | JUP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-05-06 | −19.8% | −9.1% | −10.7% | PUMP, RAY, PYTH, MPLX | JUP, ORE, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-06-05 | +44.2% | +12.6% | +31.6% | PUMP, JUP, RAY, MPLX | ORE, PYTH, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | −12.0% | −11.8% | −0.2% | PUMP, JUP, RAY, ORCA, MPLX | ORE, PYTH, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-08-04 | +22.2% | +20.5% | +1.7% | JUP, RAY, MET, ORCA, MPLX | PUMP, ORE, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-09-03 | +71.4% | +46.3% | +25.0% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-10-03 | −12.0% | −13.6% | +1.6% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-11-02 | −17.3% | −20.3% | +3.0% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |

### 16.8 Every period: top third against bottom third by net yield (`net`)

| Start | Tokens | Top third | Bottom third | All | Gap | Top third members | Bottom third members |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2025-04-11 | 11 | +76.6% | +65.7% | +53.0% | +11.0% | CLOUD, RAY, KMNO | PRCL, GEOD, JUP |
| 2025-05-11 | 11 | −12.9% | −23.1% | −19.4% | +10.2% | RAY, CLOUD, MPLX | GEOD, PRCL, DBR |
| 2025-06-10 | 11 | −14.3% | +33.3% | +0.3% | −47.6% | RAY, GEOD, CLOUD | PRCL, KMNO, DBR |
| 2025-07-10 | 11 | +16.3% | −1.6% | +9.8% | +17.9% | RAY, GEOD, MPLX | DBR, KMNO, CLOUD |
| 2025-08-09 | 11 | −0.3% | −3.8% | +0.9% | +3.5% | RAY, ORCA, GEOD | KMNO, DRIFT, CLOUD |
| 2025-09-08 | 12 | −6.8% | +36.0% | +11.2% | −42.8% | RAY, MPLX, ORCA, RENDER | PRCL, DRIFT, KMNO, CLOUD |
| 2025-10-08 | 13 | −42.4% | −25.7% | −34.7% | −16.7% | MPLX, RAY, ORCA, PYTH | JTO, DBR, KMNO, CLOUD |
| 2025-11-07 | 14 | −20.9% | −16.0% | −20.8% | −4.9% | PUMP, MPLX, RAY, ORCA | PRCL, DBR, KMNO, GEOD |
| 2025-12-07 | 14 | −9.9% | −5.9% | +0.7% | −4.1% | PUMP, MPLX, JUP, RAY | DBR, DRIFT, KMNO, GEOD |
| 2026-01-06 | 14 | −29.9% | −34.0% | −31.4% | +4.0% | PUMP, MPLX, RAY, JUP | JTO, DBR, KMNO, DRIFT |
| 2026-02-05 | 16 | −10.0% | −8.0% | −9.1% | −2.0% | PUMP, MPLX, GEOD, ORE, MET | PRCL, JTO, DBR, KMNO, DRIFT |
| 2026-03-07 | 16 | +0.2% | −11.8% | −11.8% | +12.0% | PUMP, GEOD, MPLX, RAY, ORCA | PRCL, JTO, JUP, DBR, KMNO |
| 2026-04-06 | 16 | +29.1% | +12.1% | +18.8% | +17.0% | PUMP, MPLX, RAY, ORCA, PYTH | JTO, JUP, DBR, KMNO, GEOD |
| 2026-05-06 | 16 | −15.9% | +3.2% | −11.8% | −19.1% | PUMP, MPLX, RAY, PYTH, RENDER | JTO, MET, DBR, KMNO, GEOD |
| 2026-06-05 | 16 | +32.5% | +18.8% | +20.5% | +13.6% | PUMP, MPLX, RAY, JUP, RENDER | DBR, KMNO, PYTH, GEOD, DRIFT |
| 2026-07-05 | 16 | −12.0% | −13.0% | −11.8% | +1.0% | PUMP, MPLX, JUP, RAY, ORCA | JTO, DBR, KMNO, PYTH, DRIFT |
| 2026-08-04 | 16 | +22.2% | +12.3% | +21.0% | +9.8% | MPLX, JUP, RAY, ORCA, MET | JTO, DBR, KMNO, PYTH, PRCL |
| 2026-09-03 | 16 | +71.4% | +40.0% | +54.2% | +31.3% | MPLX, JUP, RAY, ORCA, PYTH | DBR, KMNO, DRIFT, PUMP, PRCL |
| 2026-10-03 | 16 | −12.0% | −20.7% | −13.1% | +8.7% | MPLX, RAY, ORCA, JUP, PYTH | DBR, KMNO, DRIFT, PUMP, PRCL |
| 2026-11-02 | 16 | −17.3% | −18.8% | −19.3% | +1.5% | RAY, ORCA, JUP, MPLX, PYTH | DBR, KMNO, PUMP, DRIFT, GEOD |

### 16.9 Every period: top third against bottom third by headline yield (`headline`)

| Start | Tokens | Top third | Bottom third | All | Gap | Top third members | Bottom third members |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2025-04-11 | 11 | +49.0% | +70.7% | +53.0% | −21.7% | MPLX, JUP, ORCA | DRIFT, CLOUD, PRCL |
| 2025-05-11 | 11 | −22.6% | −12.6% | −19.4% | −10.1% | MPLX, JUP, GEOD | DRIFT, CLOUD, PRCL |
| 2025-06-10 | 11 | −9.9% | −7.6% | +0.3% | −2.3% | MPLX, JUP, GEOD | DRIFT, CLOUD, PRCL |
| 2025-07-10 | 11 | +16.3% | +6.1% | +9.8% | +10.2% | MPLX, RAY, GEOD | DRIFT, CLOUD, PRCL |
| 2025-08-09 | 11 | +23.5% | −8.7% | +0.9% | +32.2% | RAY, MPLX, GEOD | DRIFT, CLOUD, PRCL |
| 2025-09-08 | 12 | +7.2% | +36.0% | +11.2% | −28.8% | DBR, RAY, GEOD, MPLX | KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | 13 | −31.0% | −33.4% | −34.7% | +2.4% | DBR, MPLX, GEOD, RAY | KMNO, DRIFT, CLOUD, PRCL |
| 2025-11-07 | 14 | −28.9% | −17.5% | −20.8% | −11.4% | PUMP, MPLX, DBR, RAY | KMNO, DRIFT, CLOUD, PRCL |
| 2025-12-07 | 14 | −12.6% | +2.2% | +0.7% | −14.9% | PUMP, MPLX, DBR, JUP | KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | 14 | −20.7% | −42.5% | −31.4% | +21.8% | PUMP, MPLX, DBR, GEOD | KMNO, DRIFT, CLOUD, PRCL |
| 2026-02-05 | 16 | −10.0% | −11.6% | −9.1% | +1.6% | ORE, PUMP, MET, MPLX, GEOD | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-03-07 | 16 | −5.2% | −28.5% | −11.8% | +23.4% | ORE, PUMP, GEOD, MPLX, RAY | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | 16 | +15.4% | +5.7% | +18.8% | +9.7% | ORE, PUMP, MPLX, GEOD, DBR | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-05-06 | 16 | +6.0% | −19.6% | −11.8% | +25.6% | ORE, PUMP, GEOD, MPLX, DBR | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-06-05 | 16 | +37.8% | +7.8% | +20.5% | +30.0% | PUMP, ORE, GEOD, MPLX, DBR | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | 16 | −14.6% | −3.5% | −11.8% | −11.1% | ORE, PUMP, DBR, GEOD, MPLX | PYTH, KMNO, DRIFT, CLOUD, PRCL |
| 2026-08-04 | 16 | +28.4% | +25.6% | +21.0% | +2.8% | ORE, PUMP, MPLX, GEOD, DBR | PYTH, KMNO, DRIFT, CLOUD, PRCL |
| 2026-09-03 | 16 | +49.9% | +58.6% | +54.2% | −8.6% | ORE, PUMP, MPLX, GEOD, DBR | MET, KMNO, DRIFT, CLOUD, PRCL |
| 2026-10-03 | 16 | −5.2% | −21.6% | −13.1% | +16.4% | ORE, PUMP, GEOD, RAY, DBR | RENDER, KMNO, DRIFT, CLOUD, PRCL |
| 2026-11-02 | 16 | −22.5% | −10.6% | −19.3% | −11.8% | ORE, PUMP, RAY, DBR, GEOD | RENDER, KMNO, DRIFT, CLOUD, PRCL |

---

## 17. Languages: 249, chosen automatically

### 17.1 Which language the page opens in

A visitor should not have to look for the language menu. The starting language is chosen in this order, and the first rule that gives an answer wins:

| Order | Rule | Saved? |
|---:|---|---|
| 1 | `?lang=<code>` in the address, for example `?lang=en` | Yes, as if picked in the menu |
| 2 | A language the visitor picked earlier in the menu (`ballast.lang` in local storage) | Already saved |
| 3 | The visitor's country, from `/api/locale`, with a browser language spoken in that country preferred | No |
| 4 | The first browser language Ballast ships (`navigator.languages`) | No |
| 5 | English | No |

Rule 3 runs after the first paint: the page starts in the browser language (rule 4), asks `/api/locale` for the country, and switches once if the country calls for another language. Only choices the visitor makes are saved, so a traveller who opens the page in another country gets that country's language next time, unless they picked one.

Examples (each one is covered by `tests/locale.test.mjs` or was checked on the production site in a real browser with the country answer simulated):

| Country | Browser language | Page opens in |
|---|---|---|
| United States | English (`en-US`) | English |
| United States | French (`fr-FR`) | English (French is not a language of the US in the country table) |
| United States | Spanish (`es-US`) | Spanish (Spanish is spoken in the US) |
| France | English | French |
| Germany | any | German |
| China | Chinese (`zh-CN`) | Chinese (Simplified) |
| Taiwan | Chinese (`zh-TW`) | Chinese (Traditional) |
| Saudi Arabia | English | Arabic |
| United Arab Emirates | Arabic (`ar-AE`) | Arabic |
| Israel | Hebrew (`he-IL`) | Hebrew |
| Japan | Japanese | Japanese |
| Indonesia | Indonesian | Bahasa Indonesia |
| Switzerland | French (`fr-CH`) | French (the browser language is one of Switzerland's languages) |
| Belgium | French (`fr-BE`) | French |
| Canada | French (`fr-CA`) | French (Canada) |
| Canada | English (`en-CA`) | English |
| Portugal | any | Portuguese (Portugal) |
| Unknown (local development) | French | French (no country answer, the browser language stays) |

### 17.2 Matching browser tags to shipped languages

`matchTag()` tries the full tag, then language plus script or region, then the bare language: `zh-Hant-TW` → `zh-hant` → `zh`. A few browser codes differ from the file names the translations use:

| Browser code | Shipped as |
|---|---|
| `zh`, `zh-Hans` | `zh-CN` |
| `zh-HK`, `zh-MO`, `zh-Hant` | `zh-TW` |
| `he` | `iw` |
| `jv` | `jw` |
| `nb`, `nn` | `no` |
| `fil` | `tl` |

Regional variants that exist as their own files win over the base language: `fr-CA` opens French (Canada), `pt-PT` opens Portuguese (Portugal).

### 17.3 Only the latest request lands

Translations other than English and Indonesian are fetched when needed. If two language changes overlap (for example the browser language file is still loading when the country answer arrives), the app remembers only the most recent request and ignores the older one when it finishes. Without that guard, a slow French file could overwrite the English that the country rule chose a moment later; this case was reproduced on production with an artificially slowed file and is fixed.

### 17.4 Right-to-left and local formats

- Arabic, Hebrew, Persian (and Dari), Urdu, Pashto, Sindhi, Uyghur, Yiddish, Dhivehi, Sorani Kurdish, Baluchi and Kashmiri set `dir="rtl"` on the page. The detail sheet then slides in from the left.
- Numbers, money and dates use the browser's `Intl` formatter for the chosen language (`1.234,5` in German, and the locale's own digits where it has them). An unknown locale falls back to `en-US`.
- `lang` on the `<html>` element follows the chosen language, so screen readers pronounce the text correctly.

### 17.5 How the translations are made

- **English** (`src/i18n/en.ts`) is the source. **Bahasa Indonesia** (`src/i18n/id.ts`) is written and checked by hand. Both are bundled with the page.
- The other **247** languages are machine-translated once by `scripts/translate.mjs` from the English dictionary (158 strings) and stored as one file each in `public/i18n/` (for example `fr.json` is 11,948 bytes, `ar.json` 14,676 bytes). A file is downloaded only when its language is used.
- Before translation, product terms (Ballast, CoinGecko, DefiLlama, Solana, SHA-256, P/E, FDV, devnet, mainnet, wallet names, the 16 token symbols, `365/90`, `t =`) are replaced by protected tokens, and numbered holes (`{0}`, `{1}`) are checked afterwards. A string whose holes or protected terms do not survive is kept in English instead of shipping a broken sentence.
- The script translates in batches of 40 strings, runs three languages at a time, retries with growing pauses, and on later runs translates only strings that are missing from a file.
- Machine-translated pages carry a short note in the language menu: "Machine translation. Numbers, token names and formulas stay in their original form."

### 17.6 All 249 languages

| Code and language | Code and language | Code and language | Code and language |
|---|---|---|---|
| `en` English (hand-checked) | `fo` Faroese | `li` Limburgish | `nso` Sepedi |
| `id` Indonesian (hand-checked) | `fj` Fijian | `ln` Lingala | `sr` Serbian |
| `ab` Abkhaz | `tl` Filipino | `lt` Lithuanian | `st` Sesotho |
| `ace` Acehnese | `fi` Finnish | `lmo` Lombard | `crs` Seychellois Creole |
| `ach` Acholi | `fon` Fon | `lg` Luganda | `shn` Shan |
| `aa` Afar | `fr` French | `luo` Luo | `sn` Shona |
| `af` Afrikaans | `fr-CA` French (Canada) | `lb` Luxembourgish | `scn` Sicilian |
| `sq` Albanian | `fy` Frisian | `mk` Macedonian | `szl` Silesian |
| `alz` Alur | `fur` Friulian | `mad` Madurese | `sd` Sindhi |
| `am` Amharic | `ff` Fulani | `mai` Maithili | `si` Sinhala |
| `ar` Arabic | `gaa` Ga | `mak` Makassar | `sk` Slovak |
| `hy` Armenian | `gl` Galician | `mg` Malagasy | `sl` Slovenian |
| `as` Assamese | `ka` Georgian | `ms` Malay | `so` Somali |
| `av` Avar | `de` German | `ms-Arab` Malay (Jawi) | `es` Spanish |
| `awa` Awadhi | `el` Greek | `ml` Malayalam | `su` Sundanese |
| `ay` Aymara | `gn` Guarani | `mt` Maltese | `sus` Susu |
| `az` Azerbaijani | `gu` Gujarati | `mam` Mam | `sw` Swahili |
| `ban` Balinese | `ht` Haitian Creole | `gv` Manx | `ss` Swati |
| `bal` Baluchi | `cnh` Hakha Chin | `mi` Maori | `sv` Swedish |
| `bm` Bambara | `ha` Hausa | `mr` Marathi | `ty` Tahitian |
| `bci` Baoulé | `haw` Hawaiian | `mh` Marshallese | `tg` Tajik |
| `ba` Bashkir | `iw` Hebrew | `mwr` Marwadi | `ber-Latn` Tamazight |
| `eu` Basque | `hil` Hiligaynon | `mfe` Mauritian Creole | `ber` Tamazight (Tifinagh) |
| `btx` Batak Karo | `hi` Hindi | `chm` Meadow Mari | `ta` Tamil |
| `bts` Batak Simalungun | `hmn` Hmong | `mni-Mtei` Meiteilon (Manipuri) | `tt` Tatar |
| `bbc` Batak Toba | `hu` Hungarian | `min` Minang | `te` Telugu |
| `be` Belarusian | `hrx` Hunsrik | `lus` Mizo | `tet` Tetum |
| `bem` Bemba | `iba` Iban | `mn` Mongolian | `th` Thai |
| `bn` Bengali | `is` Icelandic | `my` Myanmar (Burmese) | `bo` Tibetan |
| `bew` Betawi | `ig` Igbo | `nhe` Nahuatl (Eastern Huasteca) | `ti` Tigrinya |
| `bho` Bhojpuri | `ilo` Ilocano | `ndc-ZW` Ndau | `tiv` Tiv |
| `bik` Bikol | `iu-Latn` Inuktut (Latin) | `nr` Ndebele (South) | `tpi` Tok Pisin |
| `bs` Bosnian | `iu` Inuktut (Syllabics) | `new` Nepalbhasa (Newari) | `to` Tongan |
| `br` Breton | `ga` Irish | `ne` Nepali | `lua` Tshiluba |
| `bg` Bulgarian | `it` Italian | `bm-Nkoo` NKo | `ts` Tsonga |
| `bua` Buryat | `jam` Jamaican Patois | `no` Norwegian | `tn` Tswana |
| `yue` Cantonese | `ja` Japanese | `nus` Nuer | `tcy` Tulu |
| `ca` Catalan | `jw` Javanese | `oc` Occitan | `tum` Tumbuka |
| `ceb` Cebuano | `kac` Jingpo | `or` Odia (Oriya) | `tr` Turkish |
| `ch` Chamorro | `kl` Kalaallisut | `om` Oromo | `tk` Turkmen |
| `ce` Chechen | `kn` Kannada | `os` Ossetian | `tyv` Tuvan |
| `ny` Chichewa | `kr` Kanuri | `pag` Pangasinan | `ak` Twi |
| `zh-CN` Chinese (Simplified) | `pam` Kapampangan | `pap` Papiamento | `udm` Udmurt |
| `zh-TW` Chinese (Traditional) | `kk` Kazakh | `ps` Pashto | `uk` Ukrainian |
| `chk` Chuukese | `kha` Khasi | `fa` Persian | `ur` Urdu |
| `cv` Chuvash | `km` Khmer | `pl` Polish | `ug` Uyghur |
| `co` Corsican | `cgg` Kiga | `pt` Portuguese (Brazil) | `uz` Uzbek |
| `crh` Crimean Tatar (Cyrillic) | `kg` Kikongo | `pt-PT` Portuguese (Portugal) | `ve` Venda |
| `crh-Latn` Crimean Tatar (Latin) | `rw` Kinyarwanda | `pa` Punjabi (Gurmukhi) | `vec` Venetian |
| `hr` Croatian | `ktu` Kituba | `pa-Arab` Punjabi (Shahmukhi) | `vi` Vietnamese |
| `cs` Czech | `trp` Kokborok | `qu` Quechua | `war` Waray |
| `da` Danish | `kv` Komi | `kek` Qʼeqchiʼ | `cy` Welsh |
| `fa-AF` Dari | `gom` Konkani | `rom` Romani | `wo` Wolof |
| `dv` Dhivehi | `ko` Korean | `ro` Romanian | `xh` Xhosa |
| `din` Dinka | `kri` Krio | `rn` Rundi | `sah` Yakut |
| `doi` Dogri | `ku` Kurdish (Kurmanji) | `ru` Russian | `yi` Yiddish |
| `dov` Dombe | `ckb` Kurdish (Sorani) | `se` Sami (North) | `yo` Yoruba |
| `nl` Dutch | `ky` Kyrgyz | `sm` Samoan | `yua` Yucatec Maya |
| `dyu` Dyula | `lo` Lao | `sg` Sango | `zap` Zapotec |
| `dz` Dzongkha | `ltg` Latgalian | `sa` Sanskrit | `zu` Zulu |
| `eo` Esperanto | `la` Latin | `sat-Latn` Santali (Latin) |  |
| `et` Estonian | `lv` Latvian | `sat` Santali (Ol Chiki) |  |
| `ee` Ewe | `lij` Ligurian | `gd` Scots Gaelic |  |

### 17.7 Country table (180 countries)

The first language listed for a country is the default; any other listed language wins when the browser asks for it.

| Country → languages | Country → languages | Country → languages | Country → languages |
|---|---|---|---|
| `AD` → `ca` | `EC` → `es` `qu` | `LB` → `ar` `fr` | `PY` → `es` `gn` |
| `AE` → `ar` | `EE` → `et` | `LI` → `de` | `QA` → `ar` |
| `AF` → `ps` `fa` | `EG` → `ar` | `LK` → `si` `ta` | `RO` → `ro` |
| `AL` → `sq` | `ER` → `ti` `ar` | `LR` → `en` | `RS` → `sr` |
| `AM` → `hy` | `ES` → `es` `ca` `eu` `gl` | `LS` → `st` `en` | `RU` → `ru` |
| `AO` → `pt` | `ET` → `am` `om` `ti` | `LT` → `lt` | `RW` → `rw` `en` `fr` |
| `AR` → `es` | `FI` → `fi` `sv` | `LU` → `lb` `fr` `de` | `SA` → `ar` |
| `AT` → `de` | `FJ` → `en` `fj` | `LV` → `lv` | `SD` → `ar` `en` |
| `AU` → `en` | `FO` → `fo` | `LY` → `ar` | `SE` → `sv` |
| `AZ` → `az` | `FR` → `fr` | `MA` → `ar` `fr` | `SG` → `en` `zh-CN` `ms` `ta` |
| `BA` → `bs` | `GA` → `fr` | `MC` → `fr` | `SI` → `sl` |
| `BD` → `bn` | `GB` → `en` `cy` `gd` | `MD` → `ro` | `SK` → `sk` |
| `BE` → `nl` `fr` `de` | `GE` → `ka` | `ME` → `sr` | `SL` → `en` `kri` |
| `BF` → `fr` | `GH` → `en` `ak` `ee` | `MG` → `mg` `fr` | `SN` → `fr` `wo` |
| `BG` → `bg` | `GL` → `kl` | `MK` → `mk` | `SO` → `so` `ar` |
| `BH` → `ar` | `GM` → `en` | `ML` → `fr` `bm` | `SR` → `nl` |
| `BI` → `rn` `fr` | `GN` → `fr` | `MM` → `my` | `SS` → `en` |
| `BJ` → `fr` | `GQ` → `es` | `MN` → `mn` | `SV` → `es` |
| `BN` → `ms` | `GR` → `el` | `MO` → `zh-TW` `pt` | `SY` → `ar` |
| `BO` → `es` `qu` `ay` | `GT` → `es` | `MR` → `ar` | `SZ` → `en` |
| `BR` → `pt` | `GW` → `pt` | `MT` → `mt` `en` | `TD` → `fr` `ar` |
| `BT` → `en` | `HK` → `zh-TW` `en` | `MU` → `mfe` `en` `fr` | `TG` → `fr` `ee` |
| `BW` → `en` | `HN` → `es` | `MV` → `dv` | `TH` → `th` |
| `BY` → `be` `ru` | `HR` → `hr` | `MW` → `en` `ny` | `TJ` → `tg` `ru` |
| `BZ` → `en` `es` | `HT` → `ht` `fr` | `MX` → `es` | `TL` → `tet` `pt` |
| `CA` → `en` `fr` | `HU` → `hu` | `MY` → `ms` `en` | `TM` → `tk` |
| `CD` → `fr` `ln` | `ID` → `id` `jv` `su` | `MZ` → `pt` | `TN` → `ar` `fr` |
| `CF` → `fr` `sg` | `IE` → `en` `ga` | `NA` → `en` `af` | `TO` → `to` `en` |
| `CG` → `fr` `ln` | `IL` → `he` `ar` | `NE` → `fr` `ha` | `TR` → `tr` |
| `CH` → `de` `fr` `it` | `IN` → `hi` `en` `bn` `te` `mr` `ta` `ur` `gu` `kn` `ml` `or` `pa` `as` | `NG` → `en` `ha` `yo` `ig` | `TT` → `en` |
| `CI` → `fr` | `IQ` → `ar` `ckb` | `NI` → `es` | `TW` → `zh-TW` |
| `CL` → `es` | `IR` → `fa` | `NL` → `nl` | `TZ` → `sw` `en` |
| `CM` → `fr` `en` | `IS` → `is` | `NO` → `no` | `UA` → `uk` |
| `CN` → `zh-CN` | `IT` → `it` | `NP` → `ne` | `UG` → `en` `sw` `lg` |
| `CO` → `es` | `JM` → `en` | `NZ` → `en` `mi` | `US` → `en` `es` |
| `CR` → `es` | `JO` → `ar` | `OM` → `ar` | `UY` → `es` |
| `CU` → `es` | `JP` → `ja` | `PA` → `es` | `UZ` → `uz` |
| `CV` → `pt` | `KE` → `en` `sw` | `PE` → `es` `qu` | `VA` → `it` |
| `CY` → `el` `tr` | `KG` → `ky` `ru` | `PG` → `en` `tpi` | `VE` → `es` |
| `CZ` → `cs` | `KH` → `km` | `PH` → `en` `tl` `ceb` | `VN` → `vi` |
| `DE` → `de` | `KP` → `ko` | `PK` → `ur` `en` `pa` | `WS` → `sm` `en` |
| `DJ` → `fr` `ar` `so` | `KR` → `ko` | `PL` → `pl` | `YE` → `ar` |
| `DK` → `da` | `KW` → `ar` | `PR` → `es` `en` | `ZA` → `en` `af` `zu` `xh` |
| `DO` → `es` | `KZ` → `kk` `ru` | `PS` → `ar` | `ZM` → `en` |
| `DZ` → `ar` `fr` | `LA` → `lo` | `PT` → `pt-PT` `pt` | `ZW` → `en` `sn` |

---

## 18. Themes, motion and accessibility

### 18.1 Two themes

| | Dark (default) | Light |
|---|---|---|
| Mood | Deep sea at night: navy background, amber accents | Chart paper: warm off-white background, the same accents |
| Browser bar colour (`theme-color`) | `#07151b` | `#f2eee4` |
| Saved as | `ballast.theme = "dark"` | `ballast.theme = "light"` |

A small inline script in `index.html` applies the saved theme before the first paint, so the page never flashes the wrong theme. The switch in the header moves a knob with a sun or a moon. In browsers with View Transitions, the new theme spreads out as a circle from the switch; elsewhere the colours cross-fade in about 220 ms; when the visitor prefers reduced motion, the change is instant.

### 18.2 Type

Fraunces (headlines and large figures), Inter (text) and JetBrains Mono (addresses, hashes, codes), loaded from Google Fonts with `display=swap`.

### 18.3 Motion

| Motion | Where | With "reduce motion" |
|---|---|---|
| Ship bobbing on the waterline, sinking or rising with the net yield | Hero | Still |
| Sections fading and rising into view on scroll | Whole page | Shown at once |
| Board rows appearing one after another, 35 ms apart | Board | Instant |
| Sheet sliding in | Detail sheet | Instant |
| Ring pulse, orbiting dot, check mark drawing itself | Wallet connection | Reduced to the end state |
| Circle reveal of the new theme | Theme switch | Simple colour change |

The rule in CSS is global: under `prefers-reduced-motion: reduce`, every animation and transition is cut to 1 ms and runs once.

### 18.4 Accessibility

- A "Skip to content" link is the first focusable element.
- Every control is a real button or link and works with the keyboard; the language list supports ↑, ↓, Enter and Escape.
- Sortable columns carry `aria-sort`; filter buttons and the hero token picker carry `aria-pressed`.
- The detail sheet moves focus inside when it opens, closes with Escape and returns focus to the row that opened it.
- The hero's key sentence sits in a live region, so a screen reader announces it when another token is picked.
- Verdicts are always written in words next to their colour, so colour is never the only signal.

---

## 19. Privacy and security

### 19.1 What Ballast stores

| Where | What | When |
|---|---|---|
| Visitor's browser, local storage | `ballast.theme` | When the theme is switched |
| Visitor's browser, local storage | `ballast.lang` | Only when a language is picked in the menu or set with `?lang=` |
| Ballast's servers | Nothing | Ballast has no database, no accounts, no cookies and no analytics script |

### 19.2 What leaves the browser

| Request | Carries | Goes to |
|---|---|---|
| `/api/wallet?owner=…` | The wallet address (connected or pasted) | Ballast's route, then a Solana mainnet RPC |
| `/api/check?mint=…` | The mint address | Ballast's route, then CoinGecko, DefiLlama and Solana mainnet |
| `/api/locale` | Nothing beyond the request itself | Ballast's route, which returns only the country code Vercel attached |
| Verify now | The public transaction signature | `api.devnet.solana.com` |
| Fonts and logos | Nothing personal | Google Fonts, CoinGecko's image CDN |

Wallet and mint addresses are public onchain data. They pass through to the RPC and are not stored by Ballast; like any web request, they can appear in the hosting provider's standard request logs.

### 19.3 Wallets

Read-only by design. Ballast asks the wallet for its public key and nothing else; there is no call to sign a message or a transaction anywhere in the code. "Disconnect" ends the session in the wallet adapter.

### 19.4 Keys and secrets

- The CoinGecko key exists only as a server environment variable. It is sent in a header, stripped from error messages, never logged and never shipped to the browser.
- `.env` is ignored by git. `.env.example` contains variable names and comments, no values.
- The devnet keypair used for stamping is read from a file path at stamp time and never printed or committed. The repository contains no secret key.

### 19.5 Input checks and limits

- Addresses are checked against the base58 alphabet and a length of 32 to 44 characters on the page and again on the server, before any network call. Anything else gets HTTP 400.
- Every route answers with a cache header, so repeated requests are served from Vercel's cache instead of reaching CoinGecko or Solana again.
- API routes return error text but never stack traces or environment values.

### 19.6 Reporting a problem

Open an issue on the GitHub repository. For anything sensitive, open an issue that asks for a private channel without including the details.

---

## 20. Run it locally

### 20.1 Requirements

- Node.js 20 or newer and npm.
- Optional: a CoinGecko Pro API key for the live routes (`/api/snapshot`, `/api/check`). Without one, the page runs on the stamped snapshot and the wallet route still works.

### 20.2 Steps

```bash
git clone https://github.com/bryankwandou/ballast.git
cd ballast
npm install
cp .env.example .env        # then put your key after COINGECKO_API_KEY=
npm run dev                 # opens on http://localhost:5173
```

The dev server serves the four `api/*.js` routes itself (a small plugin in `vite.config.ts`) and loads `.env` into them, so everything works as in production. `/api/locale` answers `{ "country": null }` locally, so the page follows the browser language.

### 20.3 Environment variables

| Variable | Needed for | Default |
|---|---|---|
| `COINGECKO_API_KEY` | `npm run data`, `/api/snapshot`, `/api/check` | none (live routes answer 502 without it) |
| `SOLANA_RPC_URL` | Mint and wallet reads on mainnet | `https://api.mainnet-beta.solana.com` |
| `BALLAST_DEVNET_KEYPAIR` | `npm run attest` only: path to a devnet keypair JSON | `~/.config/solana/id.json` |
| `SOLANA_DEVNET_RPC` | `npm run attest` only | `https://api.devnet.solana.com` |

### 20.4 npm scripts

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

## 21. Rebuild the data and stamp it again

```bash
npm run data      # pull CoinGecko + DefiLlama + Solana, write public/data/*.json
npm test          # the engine and the routes still agree
npm run attest    # one Memo transaction on devnet with both hashes
```

What `npm run data` prints: one symbol per token as it finishes, `CoinGecko calls: 33`, the size of the slug map, a table with market cap, holder revenue, dilution, headline and net yield, verdict, mint authority and supply gap per token, and the summary line of each of the five backtests. It also writes the raw charts and revenue series to `.cache/` (ignored by git), which is what section 7.6 uses.

What `npm run attest` needs and does:

1. `BALLAST_DEVNET_KEYPAIR` pointing at a devnet keypair file with a little devnet SOL (one stamp costs 5,000 lamports; the script refuses to send with less than 10,000).
2. It recomputes the snapshot hash and stops if it does not equal the `sha256` field inside the file.
3. It sends the memo, waits for confirmation, prints the signature, the Explorer link, the signer and the balance before, and writes `public/data/attest.json`.

Order matters: stamp after the last change to `snapshot.json` and `backtest.json`. Any later edit to either file makes "Verify now" report "No match", which is the point of the stamp. Commit the three data files and `attest.json` together, then deploy.

---

## 22. Deploy your own copy

**Vercel (what the live site uses).**

1. Import the repository in Vercel. The framework preset is detected as Vite: build command `npm run build`, output directory `dist`.
2. Add `COINGECKO_API_KEY` (and, if you have one, `SOLANA_RPC_URL`) under Settings → Environment Variables.
3. Deploy. Files in `api/` become serverless functions automatically; no `vercel.json` is needed.

From the command line: `npx vercel deploy --prod` in a linked folder.

**Elsewhere.** `dist/` is a static site and can be served by any web server. The four routes are plain Node handlers with the signature `(req, res)` and only use `res.statusCode`, `res.setHeader` and `res.end`, so they can be mounted in Express, Fastify or a bare `http` server. Outside Vercel, `/api/locale` receives no country header and returns `null`; the page then follows the browser language.

---

## 23. Tests and quality checks

### 23.1 Automated tests (`npm test`, 22 of 22 passing)

| File | Test |
|---|---|
| `tests/engine.test.mjs` | `at()` returns the last value at or before t |
| | `sumBetween()` excludes the start and includes the end |
| | `supplyAt()` is market cap divided by price |
| | No new supply: net yield equals headline yield |
| | Dilution is new supply times today's price, annualised |
| | Falling supply is not counted as a gain |
| | Verdict thresholds |
| | Revenue history shorter than the window gives no metrics |
| | `maxSupplyJump()` finds a one-day unlock |
| | Backtest uses only data up to each start date and ranks by the chosen key |
| | Burned buybacks are added back into new supply, so a burn is not counted twice |
| | A supply drop that burns do not explain is not counted as a gain |
| `tests/locale.test.mjs` | `countryOf` reads only the two-letter geo header |
| | A visitor from the US opens in English (Spanish only when the browser asks for Spanish) |
| | Visitors elsewhere open in their own language |
| | A browser language spoken in the country wins over the country's first language |
| | Unknown country gives no answer, so the browser language stays |
| `tests/sources.test.mjs` | A 404 fails at once, without retrying |
| | Rate limits and server errors are retried until an answer arrives |
| | The key never appears in an error message |
| `tests/wallet.test.mjs` | Token program ids are valid 32-byte public keys |
| | Program ids match SPL Token and Token-2022 |

### 23.2 Build checks

`npm run build` type-checks the whole front end with TypeScript before Vite bundles it; a type error stops the build.

### 23.3 Checks run on the live site

| Check | Result |
|---|---|
| `/api/snapshot` | 200, 16 rows, `live: true` |
| `/api/check` for JUP, W and Wrapped SOL | 200, verdicts `ballast`, `adrift`, `adrift` (chapter 14.2) |
| `/api/wallet` for `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` | 200, nine tracked tokens, including PUMP from Token-2022 |
| `/api/locale` | 200, `{ "country": "<two letters>" }`, `cache-control: private, no-store` |
| Stamp | All three terminal commands in 11.5 match the memo |
| Starting language | Eleven countries from 17.1 (US, FR, DE, CN, SA, AE, CH, CA, PT, JP, ID) on the production site in Chromium, with the `/api/locale` answer simulated; the other rows are covered by the unit tests |
| Overlapping language loads | A deliberately slowed French file no longer overrides the country's English |
| Screenshots | `scripts/shot.py` renders desktop dark, desktop light and mobile dark with Playwright and records console errors and warnings |

---

## 24. Troubleshooting

| Symptom | Likely cause | What to do |
|---|---|---|
| The board says "Saved snapshot" instead of "Live from CoinGecko" | `/api/snapshot` failed: no key, rate limit, or a CoinGecko outage | Open `/api/snapshot` directly to read the error; set `COINGECKO_API_KEY`; the stamped data stays usable meanwhile |
| "Could not read this wallet. Try again in a moment." | The public Solana RPC is rate-limiting | Wait a minute, or set `SOLANA_RPC_URL` to your own RPC |
| "None of the 16 tracked tokens are in this wallet." | The address holds none of the board tokens | Use "Check a token" for other tokens |
| The token check says the mint is not listed | CoinGecko has no coin for that mint yet | Nothing to measure without market data; try again after CoinGecko lists it |
| "No match" after Verify now | The files changed after the stamp, or the browser holds an old copy | Reload without cache; if you rebuilt the data, run `npm run attest` again |
| "Could not reach Solana devnet" | The devnet RPC is busy or down | Try again later; or run the terminal check in 11.5 |
| The page opens in an unexpected language | A saved pick, `?lang=` in the address, or the country rule | Pick the language in the menu (it is then saved), or open with `?lang=en`; clearing the site's storage removes a saved pick |
| A wallet shows "Install" although it is installed | The extension is disabled or not allowed on this site | Enable it for the site and reload |
| `COINGECKO_API_KEY missing` from `npm run data` | No key in `.env` or the environment | Add the key to `.env` |
| `devnet balance too low` from `npm run attest` | The signer has under 10,000 lamports on devnet | Fund the signer from a devnet wallet you control |
| `npm install` fails on Vercel with lockfile errors | Entries in `package-lock.json` without versions | Run `npm install` locally and commit the regenerated `package-lock.json` |
| `sha256sum: command not found` (Windows PowerShell) | Not part of PowerShell | Use Git Bash or WSL, or save the file and run `certutil -hashfile backtest.json SHA256` |

---

## 25. Frequently asked questions

**Is a negative net yield a reason to sell?**
No. It says that over the last 90 days, the value of new tokens entering circulation was larger than what the protocol paid holders. Prices can rise anyway, unlock schedules end, and buybacks grow. It is a fact about dilution, not a forecast.

**Why market cap and not fully diluted value?**
Holders own a share of the tokens that exist today. New supply is measured as it enters circulation, so the denominator is the value of the tokens already circulating. FDV is shown separately ("Still locked") as a warning about supply that has not arrived yet.

**Why does Sanctum (CLOUD) show exactly 0.00%?**
DefiLlama records no holder revenue for it, and its circulating supply fell in the window. A fall that burns do not explain is not counted as a gain, so both sides are zero.

**Does Ballast count staking rewards?**
Rewards paid in new tokens are new supply and count as dilution when CoinGecko counts them as circulating. That is the right view for a holder who does not stake; a staker receives part of that supply back.

**Why 90 days?**
Long enough to smooth single buyback days, short enough to react to a new buyback programme or unlock schedule within a quarter.

**Why only 16 tokens?**
They are the large Solana protocol tokens whose protocols DefiLlama tracks, including some that pay holders nothing, so both halves of the picture are visible. Any other Solana token can be measured with "Check a token".

**Can a protocol make its number look better?**
Partly. A token can be moved out of CoinGecko's circulating count without changing who can sell it. That is why falling supply never counts as a gain, why one-day jumps trigger a warning, and why the onchain mint authority and onchain supply are shown next to the number.

**Why is PUMP so negative?**
Most of its new circulating supply arrived in steps on 15 September and 20–21 November 2026. If those steps are real releases, holders were diluted by more than they were paid; if they are reclassifications, the net yield would be +33%. Section 7.4 has the details and section 7.6 has the same check for every token.

**Is the API public?**
Yes, the four routes answer anyone. They are cached and have no service guarantee; please do not hammer them.

**Does connecting a wallet cost anything or risk anything?**
No transaction is ever created. Ballast reads the public key and the balances that anyone can read onchain.

**Why is the proof on devnet and not mainnet?**
A timestamp only needs to be public and unchangeable. Devnet provides that for free; mainnet would add cost without adding proof.

**What does "share eaten" above 100% mean?**
New supply was worth more than what holders were paid. At 2,997.8% (RENDER), new supply was about 30 times the payouts.

**How fresh is the data?**
The live board refreshes from CoinGecko at most once an hour. The stamped snapshot is fixed at 11 December 2026 17:33 UTC and is the version that can be verified.

---

## 26. Limits and known issues

- **Holder revenue is only as good as DefiLlama's classification.** Protocols that pay holders in ways DefiLlama does not track show zero; revisions on DefiLlama's side change past values.
- **Circulating supply is CoinGecko's.** Unlocks and reclassifications look the same in market data. Section 7.6 shows which results depend on single days.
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

## 27. Glossary

| Term | Meaning in Ballast |
|---|---|
| Annualise | Scale a 90-day amount to a year by multiplying with 365/90 |
| Ballast P/E | Market cap ÷ (holder revenue − new supply); empty when nothing is left |
| Base58 | The alphabet Solana uses for addresses: digits and letters without 0, O, I and l |
| Burn | Sending tokens to an address nobody controls or destroying them, which lowers supply |
| Burn share | The part of holder revenue spent on tokens that are burned |
| Buyback | A protocol buying its own token on the market with its revenue |
| Circulating supply | Tokens CoinGecko counts as available to trade; here market cap ÷ price |
| Devnet | Solana's public test network; tokens there have no market value |
| Dilution / new supply | The value of tokens that entered circulation, at today's price, per year |
| FDV | Fully diluted valuation: price × maximum or total supply |
| Freeze authority | A key that can freeze token accounts of a mint |
| Gross new supply | Net change in circulating supply plus the tokens burned out of holder revenue |
| Headline yield | Holder revenue ÷ market cap: the number usually quoted |
| Hit rate | Share of backtest periods in which the first group beat the second |
| Holder revenue | DefiLlama's measure of revenue that reaches token holders: buybacks, burns, distributions |
| Mainnet | Solana's main network, where tokens have market value |
| Market cap | Price × circulating supply |
| Memo program | A Solana program that records a short text in a transaction |
| Mint | The onchain account that defines a token: supply, decimals, authorities |
| Mint authority | A key that can create new tokens of a mint; "revoked" means nobody can |
| Net yield | (Holder revenue − new supply) ÷ market cap |
| Overlapping windows | Backtest periods that share days; they make results look more certain than they are |
| P/E | Price to earnings; here market cap ÷ holder revenue (headline) or ÷ net (Ballast) |
| SHA-256 | A hash function: any change to a file gives a completely different hash |
| Share eaten | New supply ÷ holder revenue |
| Slot | Solana's unit of time, about 400 ms; used to date a read or a transaction |
| Still locked | FDV ÷ market cap − 1: how much supply has not reached circulation yet |
| Survivorship bias | Testing only on assets that still exist, which flatters the result |
| t-statistic | Mean gap ÷ its standard error; values under 2 are usually read as "could be chance" |
| Tercile | A third of the ranked tokens |
| Token-2022 | Solana's newer token program with extensions; PUMP uses it |
| Unlock / vesting cliff | A date when locked tokens of a team, investors or a treasury become transferable |
| Walk-forward | A backtest that, at each date, uses only data available on that date |

---

## 28. Project layout, file by file

```text
ballast/
├── api/                        serverless routes (Vercel functions; also mounted by the dev server)
│   ├── _shared.js              send(), query(), origin(), isAddress()
│   ├── snapshot.js             GET /api/snapshot: live board
│   ├── check.js                GET /api/check?mint=: any Solana token
│   ├── wallet.js               GET /api/wallet?owner=: tracked balances (SPL Token + Token-2022)
│   └── locale.js               GET /api/locale: visitor country from the edge header
├── lib/                        shared by scripts, routes and tests
│   ├── engine.mjs              the math: metricsAt, verdict, eatenShare, backtest, splitTest, maxSupplyJump
│   ├── compute.mjs             buildRow(): one board row from raw inputs; byNet sort
│   ├── sources.mjs             CoinGecko client, DefiLlama revenue, Solana mint reads, retries
│   └── universe.mjs            the 16 tokens with ids, slugs and burn shares
├── scripts/
│   ├── build-data.mjs          npm run data
│   ├── attest.mjs              npm run attest (devnet Memo stamp)
│   ├── translate.mjs           npm run i18n (247 machine translations)
│   └── shot.py                 screenshots and console check with Playwright
├── src/                        React 19 + TypeScript front end
│   ├── main.tsx                wallet providers (Phantom, Solflare, Coinbase, Trust, Ledger), mainnet connection
│   ├── App.tsx                 layout, data loading, hero choice, language state
│   ├── Hull.tsx                the animated ship in the hero
│   ├── Board.tsx               the board table and the detail sheet
│   ├── Sections.tsx            wallet, token check, backtest, method and proof
│   ├── WalletConnect.tsx       wallet picker, connection animation, address chip
│   ├── LangPicker.tsx          searchable list of 249 languages
│   ├── ThemeToggle.tsx         dark and light switch with the circle reveal
│   ├── data.ts                 types, number formats, stamp verification in the browser
│   ├── index.css               all styles, both themes, motion rules
│   └── i18n/
│       ├── en.ts               English dictionary (source)
│       ├── id.ts               Indonesian dictionary (hand-checked)
│       ├── index.ts            language choice, matching, loading, RTL
│       ├── geo.ts              country → languages table (180 countries)
│       └── machine-list.json   the 247 machine-translated languages
├── public/
│   ├── data/                   snapshot.json, backtest.json, attest.json, llama-map.json
│   ├── i18n/                   247 translation files
│   ├── coingecko.png           attribution logo
│   ├── og.png                  social preview
│   └── favicon.svg
├── tests/                      engine, locale, sources and wallet tests
├── docs/screenshots/           images used in this README
├── video/                      demo video script, voice-over files and recording tools
├── index.html                  page shell, theme pre-paint script, social tags
├── vite.config.ts              dev API mount, browser polyfills for web3.js
├── .env.example                variable names only
└── package.json                scripts and dependencies
```

---

## 29. Changelog

All on 12 December 2026 (times UTC+8, as recorded in the commits):

| Time | Change |
|---|---|
| 12:31 | First release: board, hero, detail sheet, wallet, token check, backtest, devnet stamp, 249 languages, two themes |
| 12:40 | Lockfile fixed so Vercel's `npm install` succeeds |
| 12:46 | Wallet route reads Token-2022 with the correct program id (PUMP was missing); test added |
| 17:33 | First visit follows the browser language |
| 17:54 | First visit follows the visitor's country, preferring a browser language spoken there |
| 18:02 | Only the latest language request is applied |
| Later the same day | This README in English and Indonesian; the data fetcher stops retrying answers that cannot succeed (4xx), with three new tests; the devnet keypair default follows the Solana CLI default |

---

## 30. Sources

**Research on payout yield and issuance**

- Boudoukh, J., Michaely, R., Richardson, M. and Roberts, M. R. (2007). *On the Importance of Measuring Payout Yield: Implications for Empirical Asset Pricing.* The Journal of Finance, 62(2), 877–915.
- Pontiff, J. and Woodgate, A. (2008). *Share Issuance and Cross-sectional Returns.* The Journal of Finance, 63(2), 921–945.

**Reporting on token buybacks**

- CoinMarketCap Academy, *Crypto Token Buybacks Hit Record $638M, but Are They Working?*
- crypto.news, *Crypto token buybacks hit record $638M in 2026.*
- CryptoSlate, *Token buybacks spent $880M last year but prices stalled anyway.*
- Token Terminal, metric definitions (earnings as revenue minus token incentives).

**Data and protocol documentation**

- CoinGecko API documentation: https://docs.coingecko.com
- DefiLlama API documentation: https://api-docs.defillama.com
- Solana JSON-RPC documentation: https://solana.com/docs/rpc
- SPL Memo program: https://spl.solana.com/memo
- Token-2022: https://spl.solana.com/token-2022
- Solana wallet adapter: https://github.com/anza-xyz/wallet-adapter

---

## 31. Attribution and disclaimer

- **Market data by [CoinGecko](https://www.coingecko.com/en/api).** Prices, market caps, supply, history, coin details and onchain token lookups come from the CoinGecko Pro API. The CoinGecko logo is shown in the site footer as attribution.
- **Holder revenue by [DefiLlama](https://defillama.com).**
- **Onchain reads from Solana** mainnet; data stamps on Solana devnet.
- Wallet names and logos belong to their owners and appear through the official wallet adapters. Fonts: Fraunces, Inter and JetBrains Mono under the SIL Open Font License.
- Ballast is independent and is not affiliated with or endorsed by CoinGecko, DefiLlama, the Solana Foundation or any protocol on the board.
- **Not financial advice.** Ballast describes what happened over the last 90 days. It does not predict prices, and its data can contain errors from any of its sources.

---

---

# Bahasa Indonesia

Bagian ini adalah versi Bahasa Indonesia lengkap dari README di atas. Isi, tabel, dan angkanya sama. [Read in English](#ballast).

> **Catatan penulisan angka.** Bagian ini memakai titik sebagai pemisah desimal (7.24%) dan koma sebagai pemisah ribuan ($1,213.1M), sama seperti file data, kode, dan API. Dengan begitu setiap angka bisa dicocokkan langsung dengan `snapshot.json` tanpa diubah formatnya. M = juta, B = miliar, K = ribu.

**Buyback belum tentu imbal hasil sebelum dikurangi suplai baru.**

Ballast menunjukkan berapa yang benar-benar diterima pemegang token protokol Solana. Ballast mengambil uang yang dibayarkan protokol ke pemegang tokennya (buyback, burn, dan bagi hasil), lalu menguranginya dengan nilai token baru yang dilepas protokol dalam 90 hari yang sama. Hasilnya satu angka per token, yaitu **hasil bersih untuk pemegang**, yang dibangun dari data pasar CoinGecko, pendapatan pemegang dari DefiLlama, dan pembacaan langsung dari Solana.

| | |
|---|---|
| Aplikasi | **https://ballast-yield.vercel.app** |
| Kode sumber | https://github.com/bryankwandou/ballast |
| Cap data di Solana devnet | [`26yj9oDF…XccY8q`](https://explorer.solana.com/tx/26yj9oDFDsNoADikm5RkRwTFvT8s4JFGYM98NnsAg1gSdJbUV62Qpr9zQ6wzeaCuoWZP5uApsmDC8vCHv9XccY8q?cluster=devnet), slot 531,982,810 |
| Data per | 11 Desember 2026, 17:33 UTC (snapshot yang dicap); papan langsung diperbarui dari CoinGecko paling sering sekali per jam |
| Track | CoinGecko API × Solana, Analytics |
| Bahasa | Inggris (bawaan untuk pengunjung dari AS), Bahasa Indonesia, dan 247 terjemahan mesin: total 249, dipilih otomatis dari negara dan browser pengunjung |
| Tes | 22 tes otomatis, semuanya lulus (`npm test`) |

![Halaman utama Ballast dalam tema gelap: contoh ORE, hasil di permukaan 104% berubah menjadi −19.2% setelah suplai baru](docs/screenshots/desktop-dark.png)

---

## Daftar isi

1. [Ballast sekilas](#1-ballast-sekilas)
2. [Masalahnya](#2-masalahnya)
3. [Apa yang diukur Ballast](#3-apa-yang-diukur-ballast)
4. [Panduan lima menit](#4-panduan-lima-menit)
5. [Setiap layar dan kontrol](#5-setiap-layar-dan-kontrol)
6. [Metrik selengkapnya](#6-metrik-selengkapnya)
7. [Contoh hitungan dengan angka nyata](#7-contoh-hitungan-dengan-angka-nyata)
8. [Profil token: ke-16 token](#8-profil-token-ke-16-token)
9. [Papan lengkap, 11 Desember 2026](#9-papan-lengkap-11-desember-2026)
10. [Cara API CoinGecko dipakai](#10-cara-api-coingecko-dipakai)
11. [Cara Solana dipakai](#11-cara-solana-dipakai)
12. [Cara DefiLlama dipakai](#12-cara-defillama-dipakai)
13. [Arsitektur](#13-arsitektur)
14. [Referensi API](#14-referensi-api)
15. [File data dan skemanya](#15-file-data-dan-skemanya)
16. [Uji balik selengkapnya](#16-uji-balik-selengkapnya)
17. [Bahasa: 249, dipilih otomatis](#17-bahasa-249-dipilih-otomatis)
18. [Tema, gerak, dan aksesibilitas](#18-tema-gerak-dan-aksesibilitas)
19. [Privasi dan keamanan](#19-privasi-dan-keamanan)
20. [Menjalankan di komputer sendiri](#20-menjalankan-di-komputer-sendiri)
21. [Membangun ulang data dan mencapnya lagi](#21-membangun-ulang-data-dan-mencapnya-lagi)
22. [Deploy salinan sendiri](#22-deploy-salinan-sendiri)
23. [Tes dan pemeriksaan mutu](#23-tes-dan-pemeriksaan-mutu)
24. [Mengatasi masalah](#24-mengatasi-masalah)
25. [Pertanyaan yang sering diajukan](#25-pertanyaan-yang-sering-diajukan)
26. [Batasan dan masalah yang diketahui](#26-batasan-dan-masalah-yang-diketahui)
27. [Glosarium](#27-glosarium)
28. [Struktur proyek, file per file](#28-struktur-proyek-file-per-file)
29. [Catatan perubahan](#29-catatan-perubahan)
30. [Sumber](#30-sumber)
31. [Atribusi dan penafian](#31-atribusi-dan-penafian)

---

## 1. Ballast sekilas

**Untuk siapa.** Siapa pun yang memegang, atau akan membeli, token protokol Solana karena "protokolnya membeli kembali tokennya sendiri". Termasuk pemegang ritel yang membaca berita buyback, penulis dan analis yang mengutip angka imbal hasil, serta anggota DAO yang memberi suara soal emisi token.

**Pertanyaan yang dijawab.** Hanya satu: setelah protokol membayar pemegang dan setelah protokol membagikan token baru, apakah pemegang untung? Hasil bersih positif berarti bayaran lebih besar dari suplai baru. Hasil bersih negatif berarti suplai baru merugikan pemegang lebih besar dari yang mereka terima.

**Fiturnya, satu kalimat per fitur.**

| Fitur | Yang Anda lakukan | Yang Anda dapat |
|---|---|---|
| Contoh di hero | Buka situsnya | Bayaran, suplai baru, dan hasil bersih satu token berdampingan, dengan pemilih untuk ke-16 token |
| Papan | Gulir ke "Papan" | 16 token protokol Solana diurutkan menurut hasil bersih, dengan pengurutan dan filter penilaian |
| Lembar detail | Klik baris mana pun | Riwayat 12 bulan, fakta suplai, cek mint onchain, dan tautan sumber |
| Wallet saya | Sambungkan Phantom, Solflare, Coinbase Wallet, Trust, atau Ledger, atau tempel alamat apa pun | Token yang dipantau di wallet itu, dibaca dari Solana mainnet, masing-masing dengan penilaiannya, ditambah hasil bersih gabungan seluruh isi wallet yang ditimbang menurut nilai |
| Cek token | Tempel alamat mint Solana apa pun | Hitungan yang sama untuk token yang tidak ada di papan, memakai pencarian token onchain CoinGecko |
| Uji balik | Gulir ke "Uji balik" | Uji walk-forward yang diterbitkan apa adanya, termasuk hasil yang lemah dan catatan kehati-hatiannya |
| Verifikasi | Tekan "Verifikasi sekarang" | Browser Anda menghitung hash file data lalu membandingkannya dengan memo yang tersimpan di Solana devnet |

**Status.**

| Bagian | Keadaan |
|---|---|
| Situs | https://ballast-yield.vercel.app, disajikan Vercel (front end statis ditambah empat route serverless) |
| Data | Snapshot yang dicap pada 11 Desember 2026 17:33 UTC; dihitung ulang langsung dari CoinGecko dan di-cache di edge selama satu jam |
| Solana | Pembacaan mainnet (akun mint, akun token wallet); cap memo di devnet untuk data yang diterbitkan |
| Tanda tangan | Tidak ada. Ballast tidak pernah meminta pengunjung menandatangani atau mengirim transaksi |
| Tes | 22 dari 22 lulus: 12 untuk mesin hitung, 5 untuk pemilihan bahasa, 3 untuk pengambil data, 2 untuk route wallet |
| Bahasa | 249 (2 dicek manual, 247 terjemahan mesin) |
| Tema | Gelap (bawaan) dan terang, diingat per browser |

---

## 2. Masalahnya

### 2.1 Buyback kembali ramai, dan dijual sebagai imbal hasil

Buyback token menjadi cara utama protokol kripto mengembalikan uang ke pemegang pada 2025 dan 2026. Laporan berbasis data Allium mencatat rekor sekitar $638M buyback token pada 2026, hampir 90% di antaranya dari Hyperliquid dan Pump.fun (CoinMarketCap Academy; crypto.news), dan CryptoSlate mencatat $880M dihabiskan untuk buyback dalam setahun sementara harga tetap datar (lihat [Sumber](#30-sumber)). Dasbor dan unggahan media sosial lalu membagi buyback tahunan dengan kapitalisasi pasar dan menyebutnya imbal hasil: "token ini memberi hasil 33%".

### 2.2 Separuh pembukuannya hilang

Bagian pemegang atas sebuah protokol tidak hanya bertambah ketika protokol membeli kembali token. Bagian itu juga menyusut setiap kali token baru masuk ke peredaran: unlock tim dan investor, hibah ekosistem, liquidity mining, emisi staking. Kalau sebuah protokol membeli kembali tokennya senilai $10M dalam setahun dan melepas token baru senilai $30M dalam tahun yang sama, pemegang rugi $20M, bukan untung $10M.

Pasar saham sudah mempelajari ini puluhan tahun lalu. Boudoukh, Michaely, Richardson, dan Roberts (2007) menunjukkan bahwa **net payout yield** (dividen ditambah buyback dikurangi penerbitan saham baru) menjelaskan imbal hasil saham jauh lebih baik daripada dividend yield saja. Pontiff dan Woodgate (2008) menemukan bahwa perusahaan yang menerbitkan banyak saham baru kemudian memberi imbal hasil lebih rendah. Ballast menerapkan pembukuan yang sama pada token Solana.

### 2.3 Wujud separuh yang hilang itu di Solana

Pada data 11 Desember 2026 (semua angka disetahunkan dari 90 hari terakhir):

- **ORE** tampak membayar pemegang **104.2%** setahun: buyback $39.8M terhadap kapitalisasi pasar $38.2M. Dalam 90 hari yang sama, suplai beredar ORE naik 7.9%, dan ORE membakar 90% dari yang dibelinya kembali. Dengan menghitung semua token yang dicetak, suplai baru bernilai **$47.1M** setahun pada harga hari ini. Yang tersisa untuk pemegang: **−19.2%**.
- **Pump.fun (PUMP)** membayar pemegang $267.5M setahun, hasil di permukaan **33.0%**. Token PUMP baru senilai $642.4M setahun masuk ke peredaran. Bersihnya: **−46.3%**. Sebagian besar suplai baru itu datang dalam dua hari saja, yang bisa berupa unlock atau perubahan cara suplai dihitung; [bagian 7.6](#76-seberapa-besar-hasil-bergantung-pada-lonjakan-satu-hari) menunjukkan setiap hasil dengan dan tanpa hari-hari seperti itu.
- **Meteora (MET)** menunjukkan **6.5%**. Setelah suplai baru: **−8.6%**.
- **Raydium (RAY)** dan **Jupiter (JUP)** bertahan: 7.6% menjadi 7.2%, dan 5.4% tetap 5.4%.

Dari 16 token di papan, protokol membayar pemegang **$402.7M** setahun sambil melepas suplai baru senilai **$1,213.1M** setahun. Sepuluh dari enam belas token punya hasil bersih negatif.

### 2.4 Mengapa alat yang ada belum menjawabnya

| Jenis alat | Yang ditampilkan | Yang hilang |
|---|---|---|
| Situs harga dan kapitalisasi pasar | Harga, kapitalisasi pasar, suplai hari ini | Tidak ada kaitan antara bayaran dan suplai baru |
| Dasbor pendapatan | Fee, pendapatan, pendapatan pemegang | Suplai baru tidak dikurangkan |
| Kalender unlock | Tanggal dan besar unlock mendatang | Tidak dibandingkan dengan yang dibayarkan ke pemegang |
| Metrik "earnings" (pendapatan dikurangi insentif) | Laba dari sisi protokol | Hanya menghitung insentif yang dilaporkan protokol, bukan semua suplai baru yang beredar |

Ballast menggabungkan kedua separuh itu dari sisi pemegang dan menaruh hasilnya di samping angka permukaan, sehingga selisihnya langsung terlihat.

---

## 3. Apa yang diukur Ballast

Untuk setiap token, selama 90 hari terakhir, disetahunkan:

| Angka | Arti sederhana | Sumber |
|---|---|---|
| **Dibayar ke pemegang / thn** | Uang yang dikirim protokol ke pemegang tokennya: buyback, burn, dan bagi hasil | `dailyHoldersRevenue` DefiLlama |
| **Suplai baru / thn** | Nilai token baru yang masuk ke peredaran, dengan harga hari ini | Kapitalisasi pasar ÷ harga di CoinGecko, hari ini dibanding 90 hari lalu |
| **Hasil di permukaan** | Dibayar ke pemegang ÷ kapitalisasi pasar: angka yang biasa dikutip | Keduanya di atas |
| **Hasil bersih** | (Dibayar ke pemegang − suplai baru) ÷ kapitalisasi pasar: yang tersisa untuk pemegang | Keduanya di atas |
| **P/E: permukaan → Ballast** | Kapitalisasi ÷ dibayar ke pemegang, lalu kapitalisasi ÷ (dibayar − suplai baru). Yang kedua kosong kalau tidak ada sisa | Keduanya di atas |
| **Penilaian** | Satu dari empat label sederhana | Hasil bersih dan hasil di permukaan |

Empat penilaian:

| Penilaian | Aturan | Arti |
|---|---|---|
| **Berbobot** | hasil bersih ≥ 3% | Bayaran mengalahkan suplai baru sebesar 3% kapitalisasi pasar atau lebih per tahun |
| **Muatan ringan** | 0% < hasil bersih < 3% | Bayaran mengalahkan suplai baru, tetapi kurang dari 3% per tahun |
| **Murah tapi jebakan** | hasil bersih ≤ 0% dan hasil di permukaan ≥ 1% | Protokol membayar pemegang, jadi tokennya terlihat murah, padahal suplai baru merugikan mereka lebih besar dari yang diterima |
| **Terombang-ambing** | selain itu | Hampir tidak ada uang yang sampai ke pemegang, sementara suplai baru terus datang |

Namanya diambil dari dunia pelayaran: ballast adalah beban penyeimbang yang menjaga kapal tetap tegak. Token yang bayarannya lebih berat dari suplai barunya "berbobot"; token yang suplai barunya lebih berat dari bayarannya "terombang-ambing".

---

## 4. Panduan lima menit

Ini jalur yang bisa diikuti pengunjung baru (atau juri). Angka di bawah berasal dari snapshot yang dicap pada 11 Desember 2026; papan langsung bisa sedikit berbeda karena diperbarui dari CoinGecko tiap jam.

**Menit 0: buka situsnya.** Buka https://ballast-yield.vercel.app. Halaman terbuka dalam bahasa negara Anda (Inggris dari Amerika Serikat, Prancis dari Prancis, Arab dari Arab Saudi, dan seterusnya). Bahasa bisa diganti kapan saja lewat tombol bahasa di header.

**Menit 0–1: hero.** Sisi kanan menampilkan satu token sebagai lambung kapal. Pada kunjungan pertama yang tampil adalah **ORE**, token "murah tapi jebakan" yang paling besar membayar pemegang di antara token yang suplainya tidak melonjak dalam satu hari. Kalimat di bawahnya berbunyi: *"ORE terlihat memberi hasil 104.2%. Setelah suplai baru dihitung, pemegang mendapat −19.2%."* Tiga angka ada di bawahnya: **$39.8M** dibayar ke pemegang per tahun, **−$47.1M** suplai baru per tahun, dan **−$7.3M** yang benar-benar diterima pemegang. Klik salah satu dari 16 tombol token di bawah lambung untuk mengganti contoh; lambung akan miring, tenggelam, atau mengapung sesuai hasil bersih token itu.

**Menit 1–2: papan.** Tekan "Lihat papan". Tabel mengurutkan 16 token protokol Solana menurut hasil bersih, terbaik di atas: RAY (+7.2%), JUP (+5.4%), ORCA (+4.8%), MPLX (+4.4%), PYTH (+2.1%) di atas; GEOD (−156.8%), PUMP (−46.3%), dan KMNO (−44.6%) di bawah. Klik judul kolom untuk mengurutkan menurut kolom itu; klik lagi untuk membalik urutan. Pakai tombol filter di atas tabel untuk menampilkan satu penilaian saja: "Berbobot 4", "Muatan ringan 1", "Murah tapi jebakan 5", "Terombang-ambing 6". Catatan di kanan filter berbunyi "Langsung dari CoinGecko" kalau data langsung per jam berhasil dimuat, atau "Snapshot tersimpan" kalau halaman menampilkan file yang dicap.

**Menit 2–3: satu token secara mendalam.** Klik baris **MET**. Sebuah lembar muncul dari samping dengan isi: penilaian dan penjelasannya, empat angka utama, kalimat seperti *"Suplai baru memakan 231.7% dari bayaran ke pemegang"*, grafik batang 12 bulan (batang hijau untuk bayaran, batang merah untuk suplai baru, masing-masing disetahunkan dari 90 harinya sendiri), suplai beredar 90 hari lalu dan sekarang, porsi yang masih terkunci (FDV dibanding kapitalisasi pasar), dan cek onchain: mint authority dicabut atau aktif, serta suplai onchain dibanding total suplai CoinGecko. Tautan di bagian bawah membuka token itu di CoinGecko, DefiLlama, dan Solana Explorer. Tekan Escape, klik di luar lembar, atau tekan × untuk menutup.

**Menit 3–4: wallet Anda sendiri.** Gulir ke "Berapa yang sebenarnya dihasilkan isi wallet Anda?". Tekan "Sambungkan wallet" di header lalu pilih wallet Anda (Ballast hanya membaca dan tidak pernah meminta tanda tangan), atau tempel alamat Solana apa pun ke kotak isian lalu tekan "Baca saldo". Ballast membaca akun token alamat itu di Solana mainnet, menyimpan token yang dipantaunya, dan menampilkan masing-masing dengan nilai, hasil bersih, dan penilaiannya, ditambah dua total: nilai yang dipantau dan hasil bersih gabungan. Untuk alamat publik `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM`, Ballast menemukan sembilan token yang dipantau senilai sekitar $103.7M pada harga snapshot, dengan hasil bersih gabungan −20.1%: sekitar −$20.8M setahun setelah dilusi.

**Menit 4: token yang tidak ada di papan.** Di "Cek token Solana apa pun", tempel sebuah mint, misalnya milik Wormhole, `85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ`, lalu tekan "Cek". Ballast bertanya ke CoinGecko koin mana pemilik mint itu, mengambil data pasar dan riwayatnya, mencari pendapatan pemegang di DefiLlama, membaca mint di Solana mainnet, lalu menjalankan hitungan yang sama. Untuk W hasilnya: tidak ada pendapatan pemegang di DefiLlama, suplai beredar naik 7.5% dalam 90 hari, suplai baru senilai $13.9M setahun, hasil bersih −28.3%, penilaian "Terombang-ambing", mint authority dicabut.

**Menit 4–5: uji balik dan buktinya.** "Apakah ini berpengaruh? Uji balik yang jujur" menunjukkan bagaimana token dengan hasil bersih positif bergerak selama 90 hari berikutnya dibanding sisanya: rata-rata +1.8% melawan −5.8%, selisih 7.5 poin, unggul di 59% tanggal mulai. Kotak di bawahnya menjelaskan mengapa itu baru petunjuk (jendela tumpang tindih, t = 1.23, hanya 16 token). Di bagian bawah, di "Metode", tekan **Verifikasi sekarang**. Browser Anda mengunduh file data yang diterbitkan, menghitung hash SHA-256-nya, membaca transaksi memo dari Solana devnet, lalu membandingkan. Hasil yang diharapkan: *"Cocok. Memo di devnet pada slot 531982810 berisi hash yang sama dengan file yang baru saja dimuat halaman ini."*

![Papan dalam tema terang dengan filter penilaian](docs/screenshots/desktop-light.png)

---

## 5. Setiap layar dan kontrol

Ballast adalah satu halaman dengan enam bagian dan header yang tetap di atas. Bab ini mendaftar setiap elemen, apa yang ditampilkan, dan bagaimana perilakunya. Label yang dikutip di sini adalah label versi Bahasa Indonesia di aplikasi.

### 5.1 Header

| Elemen | Fungsinya |
|---|---|
| **Logo Ballast** | Menggulir kembali ke atas. Tandanya berupa lambung kapal kecil dengan garis muat |
| **Tautan bagian** | Papan, Wallet saya, Cek token, Uji balik, Metode. Masing-masing melompat ke bagiannya |
| **Tombol bahasa** | Menampilkan kode bahasa yang sedang dipakai (misalnya `ID`). Membuka daftar bahasa (5.2) |
| **Saklar tema** | Gelap atau terang. Di browser yang mendukung View Transitions, tema baru menyebar dari saklar sebagai lingkaran; di browser lain warnanya memudar dalam 260 ms. Diingat di browser (`ballast.theme`) |
| **Sambungkan wallet** | Membuka pemilih wallet (5.3). Setelah tersambung, tombol ini berubah menjadi chip berisi logo wallet itu sendiri dan alamat yang dipendekkan |
| **Langsung ke isi** | Tersembunyi sampai disorot dengan keyboard; melompati header langsung ke isi utama |

### 5.2 Daftar bahasa

- Terbuka di bawah tombol bahasa sebagai panel kecil dengan kotak pencarian: "Cari 200+ bahasa".
- Dua kelompok: **Dicek manual** (English, Bahasa Indonesia) dan **Terjemahan mesin** (247 lainnya).
- Setiap entri menampilkan nama bahasa dalam aksaranya sendiri (misalnya *Français*, *العربية*, *日本語*), dengan nama Inggris sebagai cadangan kalau browser tidak bisa menamainya.
- Pencarian mencocokkan nama asli, nama Inggris, atau kode persis (`fr`, `zh-TW`, `pt-PT`).
- Keyboard: ↓ dan ↑ berpindah dalam daftar, Enter memilih, Escape menutup.
- Memilih bahasa menyimpannya di browser (`ballast.lang`). Pilihan itu menang atas deteksi otomatis pada setiap kunjungan berikutnya.
- Bahasa yang ditulis dari kanan ke kiri (Arab, Ibrani, Persia, Urdu, Pashto, Sindhi, Uyghur, Yiddish, Dhivehi, Kurdi Sorani, Baluchi, Kashmiri, Dari) membalik arah halaman menjadi kanan ke kiri.
- Bahasa terjemahan mesin menampilkan catatan: "Terjemahan mesin. Angka, nama token, dan rumus tetap dalam bentuk aslinya."

### 5.3 Pemilih wallet dan animasi sambungan

- Judul "Sambungkan wallet" dan janji dalam kata-kata sederhana: *"Hanya membaca. Ballast membaca saldo token Anda dan tidak pernah meminta tanda tangan transaksi."*
- Wallet yang ditemukan di browser tampil lebih dulu dengan tanda **Terdeteksi**. Wallet yang belum terpasang menyusul dengan tanda **Pasang**; memilihnya membuka halaman pemasangan di tab baru.
- Lima adapter resmi (Phantom, Solflare, Coinbase Wallet, Trust, Ledger) selalu tampil dengan logo asli masing-masing wallet. Wallet lain yang mendukung Wallet Standard (misalnya Backpack, Jupiter, atau OKX) muncul sendiri kalau terpasang.
- Kalau tidak ada wallet terpasang, pemilih mengatakannya dan menyarankan menempel alamat di bagian wallet.
- Setelah wallet dipilih, pemilih beralih ke tampilan sambungan: logo wallet di tengah, cincin yang berdenyut, dan titik kecil yang mengitarinya sementara kalimat *"Setujui sambungan di Phantom…"* menunggu wallet. Ketika wallet menyetujui, cincin berhenti, tanda centang tergambar sendiri, dan judul berubah menjadi "Tersambung".
- Setelah tersambung, header menampilkan chip berisi logo wallet dan alamat yang dipendekkan. Chip itu membuka menu kecil: **Salin alamat** (menampilkan "Tersalin" selama 1.4 detik) dan **Putuskan**. Escape atau klik di luar menutup menu.
- Bagian bawah pemilih berbunyi: *"Saldo dibaca dari Solana mainnet. Tidak ada yang ditandatangani atau dikirim."*
- Sambungan memakai Solana wallet adapter dengan `autoConnect`, jadi wallet yang pernah tersambung akan tersambung lagi pada kunjungan berikutnya tanpa permintaan baru.

### 5.4 Hero

| Elemen | Yang ditampilkan |
|---|---|
| Kicker | "Analitik token Solana" |
| Judul | "Buyback belum tentu imbal hasil / sebelum dikurangi suplai baru." |
| Paragraf pembuka | Satu paragraf yang menjelaskan bayaran melawan suplai baru untuk jumlah token di papan |
| Tombol | **Lihat papan** (melompat ke papan) dan **Cek wallet saya** (melompat ke bagian wallet) |
| Tanggal data | "Data per 11 Des 2026, 17:33 UTC" dalam format tanggal pengunjung |
| Lambung kapal | Kapal yang digambar dengan SVG. Panah hijau ke atas di atas dek tumbuh mengikuti pendapatan pemegang (skala log). Sebuah beban tergantung di bawah lunas dan tumbuh mengikuti suplai baru (skala log). Seluruh kapal tenggelam di bawah atau naik di atas garis air mengikuti hasil bersih, dan miring kalau hasil bersih negatif. Skala garis muat di kiri menandai +25%, 0, −25%, dan −50%. Tanda Plimsoll ada di lambung. Kapal bergoyang pelan kecuali pengunjung memilih gerak yang dikurangi |
| Kalimat kunci | "ORE terlihat memberi hasil 104.2%. Setelah suplai baru dihitung, pemegang mendapat −19.2%." Diumumkan ke pembaca layar setiap kali berubah |
| Tiga angka | Dibayar ke pemegang per tahun (hijau), suplai baru per tahun dengan harga hari ini (merah, dengan tanda minus), dan yang benar-benar diterima pemegang (hijau kalau positif, merah kalau negatif) |
| Pemilih token | Satu tombol per token dengan logonya, diwarnai menurut penilaian. Tombol yang tertekan adalah token yang sedang tampil |
| Label penilaian | Penilaian token yang tampil, dengan ikon lambung kecil |

**Token mana yang tampil pertama.** Halaman memilih token "murah tapi jebakan" yang paling besar membayar pemegang, dengan mengutamakan token yang suplai beredarnya tidak melonjak lebih dari 5% dalam satu hari. Pada data yang dicap, itu ORE ($39.8M setahun dibayar ke pemegang). PUMP membayar lebih besar, tetapi suplainya melonjak 36.7% pada 20 November 2026, dan lonjakan satu hari bisa berupa perubahan klasifikasi data, bukan pelepasan token sungguhan, sehingga kurang tepat sebagai contoh pertama.

### 5.5 Papan

**Alat di atas tabel.**

- Tombol filter: **Semua 16**, **Berbobot 4**, **Muatan ringan 1**, **Murah tapi jebakan 5**, **Terombang-ambing 6** (jumlah pada data yang dicap). Hanya satu filter yang aktif pada satu waktu; yang aktif ditandai tertekan untuk pembaca layar.
- Catatan sumber: "Langsung dari CoinGecko" kalau `/api/snapshot` menjawab, selain itu "Snapshot tersimpan".

**Kolom.**

| Kolom | Isi | Bisa diurutkan |
|---|---|---|
| Token | Logo, simbol, dan nama; seluruh sel adalah tombol yang membuka lembar detail | Tidak |
| Kapitalisasi pasar | Kapitalisasi pasar terkini dari `/coins/markets` CoinGecko, format ringkas ($308.5M) | Ya |
| Dibayar ke pemegang / thn | Pendapatan pemegang, disetahunkan dari 90 hari. Menampilkan "tidak ada" kalau nol | Ya |
| Suplai baru / thn | Dilusi, disetahunkan dari 90 hari dengan harga hari ini. Menampilkan "tidak ada" kalau nol | Ya |
| Hasil di permukaan | Pendapatan pemegang ÷ kapitalisasi pasar | Ya |
| Hasil bersih | (Pendapatan pemegang − suplai baru) ÷ kapitalisasi pasar, dengan tanda dan batang kecil. Lebar batang = nilai mutlak hasil bersih × 200, maksimal 100%, jadi +7.2% mengisi 14.5% batang dan apa pun di luar ±50% mengisi penuh | Ya (bawaan, tertinggi lebih dulu) |
| P/E: permukaan ke asli | P/E permukaan → P/E Ballast. P/E Ballast "–" ("tidak ada laba asli") kalau tidak ada sisa setelah suplai baru | Tidak |
| Penilaian | Label penilaian; mengarahkan kursor menampilkan penjelasan sederhananya | Tidak |

**Pengurutan.** Klik judul kolom yang bisa diurutkan untuk mengurutkan menurut kolom itu, tertinggi lebih dulu. Klik judul yang sama lagi untuk beralih ke terendah lebih dulu. Panah (↓ atau ↑) menunjukkan arah saat ini, dan judul kolom membawa `aria-sort` untuk pembaca layar. Baris muncul satu per satu (berjarak 35 ms).

**Klik baris.** Klik di mana saja pada baris, atau tekan Enter pada tombol token, untuk membuka lembar detail.

### 5.6 Lembar detail

Lembar ini muncul di atas halaman dan mengunci gulir halaman selama terbuka.

| Bagian | Isi |
|---|---|
| Header | Logo, nama dan simbol, harga terkini (4 angka penting) dan perubahan harga 30 hari |
| Penilaian | Label ditambah satu kalimat penjelasan |
| Empat angka | Dibayar ke pemegang / thn, Suplai baru / thn, Hasil bersih, P/E permukaan → Ballast |
| Catatan | Salah satu dari tiga kalimat: "Suplai baru memakan X dari bayaran ke pemegang." / "Tidak ada suplai baru dalam 90 hari terakhir." / "DefiLlama tidak mencatat pendapatan untuk pemegang." |
| Grafik 12 bulan | 13 titik, satu tiap 30 hari ke belakang dari hari ini. Tiap titik punya batang hijau (pendapatan pemegang) dan batang merah (suplai baru), masing-masing disetahunkan dari 90 hari titik itu sendiri dan diskalakan terhadap batang terbesar. Mengarahkan kursor ke satu kolom menampilkan bulan dan kedua nilainya |
| Fakta suplai | Suplai beredar 90 hari lalu → sekarang, dengan perubahannya dalam persen |
| Bakar (kalau ada) | Untuk ORE, RENDER, dan GEOD: porsi pendapatan pemegang yang dipakai membeli token yang lalu dibakar, nilainya per tahun, dan catatan bahwa token itu ditambahkan kembali ke suplai baru |
| Peringatan lonjakan suplai | Kalau kenaikan suplai beredar satu hari terbesar di dalam 90 hari lebih dari 5%: "Lonjakan suplai satu hari terbesar: +X pada tanggal. Lonjakan seperti ini biasanya rilis vesting, kadang perubahan cara penyedia data menghitung suplai." |
| Masih terkunci | FDV ÷ kapitalisasi pasar − 1: seberapa besar nilai token kalau semua token sudah ada hari ini |
| Cek onchain | Mint authority (aktif: token baru masih bisa dicetak; dicabut: suplai terkunci di onchain) dan suplai onchain di Solana, dengan selisih terhadap total suplai CoinGecko kalau lebih dari 1% |
| Sumber | Tautan ke token itu di CoinGecko, pendapatan pemegangnya di DefiLlama, dan mint-nya di Solana Explorer |

Menutup: tombol ×, tombol Escape, atau klik di area gelap di luar lembar. Fokus pindah ke dalam lembar saat terbuka dan kembali ke elemen yang membukanya saat tertutup.

### 5.7 Wallet saya

| Keadaan | Yang dilihat pengunjung |
|---|---|
| Diam | Judul "Berapa yang sebenarnya dihasilkan isi wallet Anda?", satu kalimat penjelasan, kotak alamat, dan tombol **Baca saldo** |
| Wallet tersambung | Kotak alamat terisi sendiri dengan alamat yang tersambung dan saldo langsung dimuat |
| Memuat | Tombol berbunyi "Membaca Solana mainnet…" dan tidak bisa ditekan |
| Alamat tidak valid | "Itu bukan alamat Solana yang valid." Pengecekannya lokal: base58, 32 sampai 44 karakter |
| Galat | "Wallet ini belum bisa dibaca. Coba lagi sebentar lagi." (misalnya ketika RPC publik membatasi permintaan) |
| Tidak ada token yang dipantau | "Tidak ada satu pun dari 16 token yang dipantau di wallet ini." |
| Hasil | Dua total dan satu baris per token yang dipantau, nilai terbesar lebih dulu |

Dua totalnya:

- **Nilai yang dipantau**: jumlah dari jumlah token × harga terkini untuk token yang dipantau.
- **Hasil bersih gabungan**: rata-rata hasil bersih token yang ditimbang menurut nilai. Di bawahnya, *"Sekitar $X per tahun setelah dilusi"* mengubahnya menjadi dolar untuk seluruh isi wallet. Sebuah catatan menjelaskan: "Ditimbang menurut nilai. Positif berarti bayaran mengalahkan suplai baru."

Setiap baris menampilkan logo token, simbol, jumlah dan nilai, hasil bersih, dan penilaian, lalu membuka lembar detail yang sama dengan papan.

### 5.8 Cek token

| Keadaan | Yang dilihat pengunjung |
|---|---|
| Diam | Judul "Cek token Solana apa pun", penjelasan, kotak mint, tombol **Cek**, dan tombol contoh untuk empat token papan pertama yang punya mint (RAY, JUP, ORCA, MPLX pada data yang dicap) |
| Memuat | "Bertanya ke CoinGecko…" |
| Tidak terdaftar | "CoinGecko belum punya koin terdaftar untuk mint ini, jadi belum ada kapitalisasi pasar atau riwayat suplai yang bisa diukur." |
| Hasil | Kartu berisi logo, nama, simbol, dan kapitalisasi pasar, penilaian, empat angka (dibayar, suplai baru, permukaan, bersih), catatan kalau DefiLlama tidak punya pendapatan pemegang untuk protokol itu ("Dihitung nol."), dan mint authority yang dibaca dari Solana mainnet |

### 5.9 Uji balik

- Judul "Apakah ini berpengaruh? Uji balik yang jujur" dan satu paragraf tentang cara kerja uji ini.
- Tiga angka besar untuk uji pembagian 90 hari: rata-rata gerak kelompok **hasil bersih positif**, rata-rata gerak kelompok **nol atau negatif**, dan **selisihnya**.
- Satu baris berisi jumlah tanggal mulai dan porsi tanggal mulai ketika kelompok positif unggul.
- Grafik batang dengan satu batang per tanggal mulai: kelompok positif dikurangi kelompok negatif selama 90 hari berikutnya, hijau di atas sumbu dan merah di bawahnya. Mengarahkan kursor menampilkan tanggal dan selisihnya.
- Kotak berjudul "Baca ini sebelum percaya" dengan tiga catatan bernomor yang diisi dari data: jendela yang tumpang tindih dan statistik t-nya, sampel yang kecil, dan hasil pengurutan menurut hasil bersih (sepertiga teratas melawan sepertiga terbawah), yang tidak menunjukkan keunggulan yang bisa diandalkan.

Bab [16](#16-uji-balik-selengkapnya) memuat setiap periode dari setiap uji.

### 5.10 Metode dan bukti

- Rumusnya dalam satu baris: `Hasil bersih = (pendapatan pemegang − suplai baru kotor × harga) ÷ kapitalisasi pasar`.
- Empat langkah bernomor: pendapatan pemegang, suplai baru (dengan penambahan kembali token yang dibakar), P/E asli, dan cek onchain.
- Tiga batasan dalam kata-kata sederhana.
- **Kartu bukti**: "Setiap snapshot yang terbit dicap di Solana". Kartu ini mendaftar hash file papan, hash file uji balik, dan penanda tangan (masing-masing dipendekkan, nilai lengkap muncul saat kursor diarahkan), tombol **Verifikasi sekarang**, dan tautan **Buka transaksinya** ke Solana Explorer (devnet). Hasilnya: "Cocok …", "Tidak cocok. File yang disajikan di sini berbeda dengan yang dicap di devnet." atau "Solana devnet tidak bisa dihubungi. Coba lagi sebentar lagi."

### 5.11 Footer

- "Data pasar oleh CoinGecko" dengan logo CoinGecko, bertaut ke halaman API CoinGecko.
- "Pendapatan pemegang oleh DefiLlama. Data onchain dibaca dari Solana mainnet."
- "Bukan nasihat keuangan. Ballast menggambarkan masa lalu, bukan meramal harga."
- Tautan ke kode sumber.

### 5.12 Ponsel

| Lebar | Yang berubah |
|---|---|
| Semua lebar | Tabel papan bergulir ke samping di dalam bingkainya sendiri, bukan memeras kolom. Lembar detail paling lebar 520 px dan memakai lebar penuh di layar yang lebih sempit. Dalam bahasa kanan ke kiri, lembar muncul dari kiri |
| Di bawah 1,060 px | Teks hero dan lambung kapal tersusun vertikal. Tautan bagian di header disembunyikan (halaman digulir biasa). Blok uji balik, wallet, dan metode menjadi satu kolom |
| Di bawah 640 px | Header makin rapat dan hanya menampilkan tanda logo. Tiga angka hero tersusun ke bawah. Kotak alamat dan mint menaruh tombolnya di bawah isian. Daftar fakta di lembar detail menaruh label di atas nilai |

Semua kontrol tetap bisa dijangkau dengan sentuhan dan keyboard. Tangkapan layar ponsel satu halaman penuh ada di `docs/screenshots/mobile-dark.png`.

![Lembar detail satu token: grafik 12 bulan, fakta suplai, dan cek onchain](docs/screenshots/detail.png)

---

## 6. Metrik selengkapnya

### 6.1 Masukan

Untuk setiap token, Ballast membutuhkan empat deret data dan satu konstanta:

| Masukan | Asalnya | Kerapatan |
|---|---|---|
| Harga dalam USD | `/coins/{id}/market_chart` CoinGecko (`prices`) | Satu titik per hari, ditambah titik terbaru |
| Kapitalisasi pasar dalam USD | Panggilan yang sama (`market_caps`) | Satu titik per hari, ditambah titik terbaru |
| Pendapatan pemegang dalam USD | `/summary/fees/{slug}?dataType=dailyHoldersRevenue` DefiLlama | Satu nilai per hari |
| Suplai beredar | Turunan: kapitalisasi pasar ÷ harga pada waktu yang sama | Satu titik per hari |
| Porsi bakar | `lib/universe.mjs` (0 kecuali diisi) | Satu konstanta per token |

Skrip build meminta riwayat grafik 730 hari (`days=730`); route langsung meminta 500 hari, yang masih mencakup riwayat 12 bulan ditambah jendela 90 hari di depannya.

### 6.2 Jendela waktu

Setiap angka diukur pada jendela **90 hari** ke belakang (`WINDOW_DAYS = 90`) yang berakhir pada waktu evaluasi `t`. Jendela dimulai pada `t0 = t − 90 hari`. Aliran di dalam jendela disetahunkan dengan mengalikannya dengan **365/90 ≈ 4.0556**.

Mengapa 90 hari: satu bulan terlalu berisik untuk pendapatan pemegang (satu hari buyback besar sudah menggoyangnya), dan satu tahun bereaksi terlalu lambat terhadap program buyback baru atau jadwal unlock baru. Satu kuartal juga periode yang dipakai sebagian besar protokol untuk melapor.

### 6.3 Rumusnya, persis seperti yang dijalankan kode

```text
k               = 365 / 90
price           = harga CoinGecko terakhir pada atau sebelum t
mcap            = kapitalisasi pasar CoinGecko terakhir pada atau sebelum t
s1              = mcap(t)  / price(t)          suplai beredar sekarang
s0              = mcap(t0) / price(t0)         suplai beredar 90 hari lalu

holderRevenue   = (jumlah pendapatan pemegang harian dengan t0 < hari ≤ t) × k
burned          = burnShare × holderRevenue
netChange       = (s1 − s0) × price × k
dilution        = max(0, netChange + burned)   suplai baru kotor, dinilai dengan harga hari ini, per tahun
net             = holderRevenue − dilution

headlineYield   = holderRevenue / mcap         hasil di permukaan
netYield        = net / mcap                   hasil bersih
headlinePE      = mcap / holderRevenue         kosong kalau holderRevenue = 0
ballastPE       = mcap / net                   kosong kalau net ≤ 0
eaten           = dilution / holderRevenue     kosong kalau holderRevenue = 0
```

Semua ini ada di `metricsAt()` dalam `lib/engine.mjs`, fungsi murni tanpa akses jaringan. Skrip build, tiga route data, dan tes semuanya memanggil fungsi yang sama, jadi papan, tampilan wallet, cek token, dan uji balik tidak mungkin berbeda soal hitungannya.

### 6.4 Mengapa suplai baru dinilai dengan harga hari ini

Pemegang yang ingin tahu berapa kerugian akibat suplai baru akan bertanya: "berapa bagian protokol yang dimiliki suplai baru itu, dalam uang hari ini?" Kapitalisasi pasar diukur dengan harga hari ini, jadi suplai baru juga diukur dengan harga hari ini. Menilai setiap token baru dengan harga pada hari token itu dilepas akan mencampur waktu unlock dengan suasana pasar pada hari itu, dan akan membuat token tampak lebih baik hanya karena harganya turun.

### 6.5 Mengapa buyback yang dibakar ditambahkan kembali

Misalkan sebuah protokol menghabiskan $10M untuk buyback dan membakar semua yang dibelinya:

- pendapatan pemegang menunjukkan **+$10M**;
- suplai beredar juga turun senilai $10M token, jadi perubahan bersih suplai sudah berisi **−$10M**.

Kalau Ballast mengurangkan perubahan bersih apa adanya, $10M yang sama terhitung dua kali: sekali sebagai bayaran dan sekali sebagai "suplai baru negatif". Dengan menambahkan kembali jumlah yang dibakar, didapat suplai baru **kotor**: apa yang dilepas protokol sebelum pembakarannya sendiri. Bayaran pun hanya terhitung satu kali.

Tiga token membakar apa yang dibelinya, dan `lib/universe.mjs` mencatat porsinya:

| Token | Porsi bakar | Alasan |
|---|---:|---|
| ORE | 90% | 90% ORE hasil buyback dikubur; 10% dikirim ke staker |
| RENDER | 100% | Keseimbangan bakar-cetak (burn-mint equilibrium): biaya pekerjaan membakar RENDER |
| GEOD | 100% | Dibeli kembali lalu dikirim ke alamat bakar |

Token lain punya porsi bakar 0: buyback-nya disimpan di treasury atau dibagikan, jadi tidak mengurangi suplai.

### 6.6 Mengapa suplai yang turun tidak dihitung sebagai keuntungan

`dilution = max(0, netChange + burned)`. Ketika suplai beredar turun lebih besar dari yang bisa dijelaskan oleh pembakaran, Ballast mencatat suplai baru nol, bukan suplai baru negatif. Penurunan seperti itu biasanya berasal dari data, bukan dari pemegang yang dibayar: CoinGecko mengklasifikasikan ulang token sebagai terkunci, treasury memindahkan token keluar dari hitungan beredar, atau kontrak bridge dikecualikan. Menghitungnya sebagai bayaran berarti perubahan pembukuan bisa menciptakan imbal hasil. Sanctum (CLOUD) adalah contoh nyatanya: suplai beredarnya turun 19.92% di jendela ini, yang akan menghasilkan "imbal hasil" sekitar 100% kapitalisasi pasar kalau ikut dihitung.

### 6.7 Mengapa suplai beredar diambil dari kapitalisasi pasar ÷ harga

CoinGecko menerbitkan kapitalisasi pasar harian dan harga harian untuk setiap koin. Membagi yang satu dengan yang lain memberi suplai beredar yang dipakai CoinGecko pada hari itu, untuk setiap hari dalam riwayat, dengan satu panggilan per koin. Deret yang sama mengisi riwayat 12 bulan dan uji balik, jadi suplai, harga, dan kapitalisasi pasar selalu berasal dari satu sumber yang konsisten. Kolom `circulating_supply` terkini dari `/coins/markets` ditampilkan di lembar detail; hitungannya memakai grafik.

### 6.8 Dua kapitalisasi pasar

Kolom "Kapitalisasi pasar" di papan menampilkan `market_cap` dari `/coins/markets`, yang diperbarui CoinGecko kira-kira setiap menit. Imbal hasil dibagi dengan kapitalisasi pasar dari `market_chart` pada waktu evaluasi, karena itulah titik yang harga dan suplainya dipakai oleh seluruh hitungan. Selisih keduanya kurang dari 0.4% pada setiap token di snapshot yang dicap (RAY: $308.47M di papan, $308.80M di hitungan). Bab 8 menampilkan keduanya untuk setiap token.

### 6.9 Penilaian dan ambang batasnya

```text
netYield ≥ 3%                                → ballast   "Berbobot"
0 < netYield < 3%                            → light     "Muatan ringan"
netYield ≤ 0 dan headlineYield ≥ 1%          → trap      "Murah tapi jebakan"
selain itu                                   → adrift    "Terombang-ambing"
tidak ada metrik (harga hilang, riwayat pendek) → unknown "Data belum cukup"
```

Garis 3% memisahkan "bayaran jelas mengalahkan suplai baru" dari "bayaran nyaris mengalahkannya". Garis 1% memisahkan protokol yang membayar pemegang dalam jumlah yang terasa (sehingga tampak murah menurut P/E permukaan) dari protokol yang hampir tidak membayar apa-apa. Keduanya angka bulat yang dipilih agar mudah dibaca; keduanya label untuk membaca tabel, bukan sinyal beli atau jual.

### 6.10 Kasus khusus yang ditangani kode

| Kasus | Yang terjadi |
|---|---|
| Harga atau kapitalisasi pasar tidak ada pada `t` atau `t0` | `metricsAt()` mengembalikan null, penilaiannya "Data belum cukup", dan barisnya turun ke paling bawah |
| Riwayat pendapatan pemegang dimulai setelah `t0 + 1 hari` | Null juga: jendela yang hanya sebagian tercakup akan mengecilkan bayaran |
| Pendapatan pemegang nol | Hasil di permukaan 0%, P/E kosong; suplai baru apa pun membuat hasil bersih negatif |
| Suplai datar atau turun, tanpa pembakaran | Dilusi 0, hasil bersih = hasil di permukaan |
| Net ≤ 0 | P/E Ballast kosong ("tidak ada laba asli") |
| Koin yang didaftarkan CoinGecko di beberapa chain | Suplai adalah suplai beredar CoinGecko di semua chain; cek onchain membandingkan mint Solana dengan total CoinGecko dan menampilkan selisihnya |

### 6.11 Yang sengaja tidak dihitung

- **Unlock di masa depan.** Hanya suplai yang sudah masuk peredaran yang dihitung. Yang masih terkunci tampil terpisah sebagai FDV ÷ kapitalisasi pasar − 1 di lembar detail.
- **Gerak harga.** Hasil bersih adalah ukuran arus kas, bukan ramalan imbal hasil.
- **Aset treasury.** Token atau stablecoin yang dipegang protokol tidak ditambahkan ke nilai pemegang.
- **Fee yang dibayar dalam token itu sendiri.** DefiLlama mengubah pendapatan pemegang ke USD pada harinya; Ballast memakai angka USD itu.
- **Imbalan staking yang dibayar dengan token baru.** Itu suplai baru. Ketika CoinGecko menghitungnya sebagai beredar, imbalan itu masuk ke dilusi, dan itu benar dari sudut pandang pemegang yang tidak melakukan staking.

### 6.12 Angka turunan yang dipakai di tempat lain

- **Hasil bersih gabungan sebuah wallet** = Σ (nilai token *i* × hasil bersih token *i*) ÷ Σ nilai token *i*, untuk token yang dipantau di wallet itu. "Sekitar $X per tahun setelah dilusi" = hasil bersih gabungan × nilai yang dipantau.
- **Lonjakan suplai satu hari terbesar** (`maxSupplyJump()`): kenaikan suplai beredar tersirat terbesar dari satu hari ke hari berikutnya di dalam jendela. Lembar detail memberi peringatan kalau nilainya di atas 5%.
- **Masih terkunci** = FDV ÷ kapitalisasi pasar − 1, dari `/coins/markets`.

---

## 7. Contoh hitungan dengan angka nyata

Semua angka berasal dari snapshot yang dicap (`public/data/snapshot.json`, 11 Desember 2026 17:33:21 UTC). Jendelanya berjalan dari 12 September 2026 17:33 UTC sampai waktu build.

### 7.1 ORE: 104.2% di permukaan, −19.2% bersih

| Langkah | Hitungan | Hasil |
|---|---|---:|
| Pendapatan pemegang di jendela | jumlah `dailyHoldersRevenue` harian | $9.81M |
| Dibayar ke pemegang per tahun | $9.81M × 365/90 | $39.80M |
| Suplai beredar | 490.5K → 529.2K ORE | +38.6K ORE (+7.87%) |
| Perubahan bersih, dalam dolar | 38.6K × $72.157 = $2.79M per 90 hari, × 365/90 | $11.30M setahun |
| Dibakar (90% pendapatan pemegang) | 0.9 × $39.80M | $35.82M setahun |
| Suplai baru (kotor) | $11.30M + $35.82M | $47.12M setahun |
| Bersih untuk pemegang | $39.80M − $47.12M | −$7.32M setahun |
| Kapitalisasi pasar | 529.2K × $72.157 | $38.18M |
| Hasil di permukaan | $39.80M ÷ $38.18M | 104.24% |
| Hasil bersih | −$7.32M ÷ $38.18M | **−19.17%** |
| P/E | $38.18M ÷ $39.80M, lalu tidak ada sisa | 0.96× → – |

Artinya: ORE menghabiskan lebih dari seluruh kapitalisasi pasarnya per tahun untuk buyback, dan 90% dari yang dibelinya dibakar. Namun suplai beredarnya tetap naik 7.87% dalam 90 hari setelah pembakaran itu, karena ORE baru terus diterbitkan (mint authority-nya aktif). Pemegang dibayar $39.8M setahun dan terdilusi $47.1M setahun. Dalam dua belas bulan terakhir, hasil bersihnya positif hanya pada satu dari sebelas titik bulanan (+2.4% pada 14 Februari 2026), sementara hasil di permukaannya tidak pernah di bawah 54.7%:

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2026-02-14 | $75.1791 | $32.22M | $52.92M | $52.15M | 164.3% | +2.4% |
| 2026-03-16 | $57.8365 | $25.45M | $39.09M | $41.00M | 153.6% | −7.5% |
| 2026-04-15 | $47.5279 | $21.37M | $29.22M | $31.65M | 136.7% | −11.4% |
| 2026-05-15 | $75.1387 | $34.44M | $25.05M | $31.60M | 72.7% | −19.0% |
| 2026-06-14 | $71.9435 | $33.62M | $29.79M | $34.74M | 88.6% | −14.7% |
| 2026-07-14 | $82.1091 | $39.10M | $35.33M | $40.62M | 90.4% | −13.5% |
| 2026-08-13 | $65.5315 | $31.49M | $36.11M | $38.39M | 114.7% | −7.3% |
| 2026-09-12 | $78.1293 | $38.33M | $32.43M | $36.57M | 84.6% | −10.8% |
| 2026-10-12 | $119.8913 | $60.60M | $33.13M | $44.02M | 54.7% | −18.0% |
| 2026-11-11 | $100.8092 | $52.54M | $40.16M | $52.80M | 76.4% | −24.1% |
| 2026-12-11 | $68.7886 | $36.38M | $39.80M | $46.50M | 109.4% | −18.4% |

Hasil ORE tidak bergantung pada satu hari tertentu: tidak ada hari di jendela ini yang menggerakkan suplai beredarnya lebih dari 5% (bagian 7.6).

### 7.2 Raydium (RAY): buyback yang bertahan

| Langkah | Hitungan | Hasil |
|---|---|---:|
| Dibayar ke pemegang per tahun | $5.77M × 365/90 | $23.40M |
| Suplai beredar | 269.74M → 269.96M RAY | +224.8K (+0.08%) |
| Suplai baru per tahun | 224.8K × $1.1438 × 365/90 | $1.04M |
| Bersih untuk pemegang | $23.40M − $1.04M | $22.36M |
| Hasil di permukaan → bersih | ÷ $308.80M | 7.58% → **7.24%** |
| P/E | permukaan → Ballast | 13.2× → 13.8× |

Suplai baru memakan 4.5% dari bayaran ke pemegang RAY. Mint authority-nya dicabut dan suplai onchain (555.00M) sama dengan total suplai CoinGecko. RAY punya hasil bersih positif pada ke-13 titik bulanan tahun lalu, antara +2.4% dan +11.2%:

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.9606 | $258.03M | $27.34M | $1.23M | 10.6% | +10.1% |
| 2026-01-15 | $1.2311 | $330.67M | $22.95M | $2.44M | 6.9% | +6.2% |
| 2026-02-14 | $0.6208 | $166.94M | $21.13M | $2.38M | 12.7% | +11.2% |
| 2026-03-16 | $0.6294 | $169.11M | $18.65M | $230.9K | 11.0% | +10.9% |
| 2026-04-15 | $0.6463 | $173.65M | $14.91M | $264.0K | 8.6% | +8.4% |
| 2026-05-15 | $0.7923 | $213.09M | $11.88M | $230.3K | 5.6% | +5.5% |
| 2026-06-14 | $0.6135 | $165.11M | $9.32M | $1.00M | 5.6% | +5.0% |
| 2026-07-14 | $0.6651 | $179.12M | $8.08M | $1.66M | 4.5% | +3.6% |
| 2026-08-13 | $0.6340 | $170.86M | $7.05M | $1.40M | 4.1% | +3.3% |
| 2026-09-12 | $1.6688 | $450.14M | $15.01M | $4.30M | 3.3% | +2.4% |
| 2026-10-12 | $2.4103 | $650.46M | $27.35M | $5.37M | 4.2% | +3.4% |
| 2026-11-11 | $1.6253 | $438.77M | $29.95M | $2.96M | 6.8% | +6.1% |
| 2026-12-11 | $1.1529 | $311.24M | $23.40M | $1.05M | 7.5% | +7.2% |

### 7.3 Meteora (MET): 6.5% yang menjadi −8.6%

| Langkah | Hitungan | Hasil |
|---|---|---:|
| Dibayar ke pemegang per tahun | $1.54M × 365/90 | $6.24M |
| Suplai beredar | 550.90M → 572.25M MET | +21.35M (+3.87%) |
| Suplai baru per tahun | 21.35M × $0.16697 = $3.56M per 90 hari, × 365/90 | $14.45M |
| Bersih untuk pemegang | $6.24M − $14.45M | −$8.22M |
| Hasil di permukaan → bersih | ÷ $95.55M | 6.53% → **−8.60%** |

Dengan P/E permukaan 15.3×, MET tampak seperti token murah. Suplai baru memakan 231.7% dari yang diterima pemegang, jadi penilaiannya "Murah tapi jebakan". Pertumbuhan suplainya tersebar: tidak ada satu hari pun yang menaikkannya lebih dari 0.87%.

### 7.4 Pump.fun (PUMP): pembayar terbesar, dengan satu catatan penting

| Langkah | Hitungan | Hasil |
|---|---|---:|
| Dibayar ke pemegang per tahun | $65.97M × 365/90 | $267.54M |
| Suplai beredar | 281.32B → 349.73B PUMP | +68.40B (+24.32%) |
| Suplai baru per tahun | 68.40B × $0.002316 = $158.41M per 90 hari, × 365/90 | $642.45M |
| Bersih untuk pemegang | $267.54M − $642.45M | −$374.91M |
| Hasil di permukaan → bersih | ÷ $809.91M | 33.03% → **−46.29%** |

Pump.fun membayar pemegang lebih besar dari gabungan lima belas token lainnya ($267.5M dari total $402.7M). Hasil negatifnya bergantung pada cara suplai beredarnya bergerak, dan gerakan itu datang bertahap, bukan mengalir stabil:

| Tanggal | Perubahan suplai beredar tersirat dari hari sebelumnya |
|---|---:|
| 15 Sep 2026 | +20.5% (281.5B → 340.4B) |
| 20 Nov 2026 | +36.7% |
| 21 Nov 2026 | −22.7% (lonjakan satu hari yang sebagian besar berbalik; levelnya berakhir sekitar 5.65% lebih tinggi) |
| Hari-hari lainnya | sekitar −0.05% per hari (suplai pelan-pelan turun) |

Lonjakan seperti 15 September adalah wujud khas cliff vesting, tetapi CoinGecko yang mengklasifikasikan ulang suplai terlihat sama persis di data pasar. Ballast tidak bisa membedakan keduanya hanya dari harga dan kapitalisasi pasar, jadi Ballast menghitung setiap lonjakan dan menampilkan peringatan "lonjakan suplai satu hari terbesar" di lembar detail. Tanpa tiga hari lonjakan itu, suplai beredar PUMP akan turun 2.36% dan hasil bersihnya sama dengan hasil di permukaannya, +33.03%. Ini juga alasan hero tidak dibuka dengan PUMP: halaman mengutamakan contoh yang suplainya tidak melonjak lebih dari 5% dalam satu hari.

### 7.5 Wormhole (W): token yang tidak ada di papan

`GET /api/check?mint=85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ` (12 Desember 2026):

| Langkah | Nilai |
|---|---:|
| Pencarian onchain CoinGecko | `wormhole` (Wormhole, W) |
| Pendapatan pemegang di DefiLlama | tidak tercatat, dihitung 0 |
| Suplai beredar | 6.455B → 6.940B (+7.51%) |
| Suplai baru per tahun | $13.91M |
| Kapitalisasi pasar | $49.09M |
| Hasil bersih | **−28.33%** |
| Penilaian | Terombang-ambing |
| Mint authority di Solana | dicabut; suplai mint Solana 9.99996B |

### 7.6 Seberapa besar hasil bergantung pada lonjakan satu hari

Tabel di bawah mengulang hitungan dengan membuang setiap gerakan suplai beredar satu hari yang melewati ±5%, memakai deret harian CoinGecko yang sama dengan yang dipakai build. Tabel ini menunjukkan hasil mana yang berasal dari aliran stabil dan mana yang bergantung pada beberapa hari yang bisa berupa unlock atau perubahan data.

| Token | Gerakan satu hari di luar ±5% dalam jendela | Perubahan suplai, versi terbit | Perubahan suplai tanpa hari-hari itu | Hasil bersih, versi terbit | Hasil bersih tanpa hari-hari itu | Penilaian tanpa hari-hari itu |
|---|---|---:|---:|---:|---:|---|
| **RAY** | tidak ada | +0.08% | +0.08% | +7.24% | +7.24% | Berbobot |
| **JUP** | tidak ada | 0.00% | 0.00% | +5.42% | +5.42% | Berbobot |
| **ORCA** | tidak ada | −0.02% | −0.02% | +4.78% | +4.78% | Berbobot |
| **MPLX** | tidak ada | +0.03% | +0.03% | +4.38% | +4.38% | Berbobot |
| **PYTH** | tidak ada | +0.07% | +0.07% | +2.10% | +2.10% | Muatan ringan |
| **CLOUD** | 2026-09-26 −16.2%; 2026-10-12 +17.6%; 2026-10-17 −18.9% | −19.92% | +0.27% | 0.00% | −1.36% | Terombang-ambing |
| **PRCL** | tidak ada | +0.95% | +0.95% | −3.81% | −3.81% | Terombang-ambing |
| **MET** | tidak ada | +3.87% | +3.87% | −8.60% | −8.60% | Murah tapi jebakan |
| **DRIFT** | tidak ada | +2.58% | +2.58% | −10.21% | −10.21% | Terombang-ambing |
| **ORE** | tidak ada | +7.87% | +7.87% | −19.17% | −19.17% | Murah tapi jebakan |
| **JTO** | tidak ada | +6.24% | +6.24% | −22.98% | −22.98% | Terombang-ambing |
| **RENDER** | tidak ada | +7.31% | +7.31% | −27.64% | −27.64% | Terombang-ambing |
| **DBR** | 2026-10-20 +10.2% | +10.20% | +0.01% | −32.11% | +5.36% | Berbobot (berubah) |
| **KMNO** | tidak ada | +12.35% | +12.35% | −44.57% | −44.57% | Terombang-ambing |
| **PUMP** | 2026-09-15 +20.5%; 2026-11-20 +36.7%; 2026-11-21 −22.7% | +24.32% | −2.36% | −46.29% | +33.03% | Berbobot (berubah) |
| **GEOD** | 2026-10-30 +61.1% | +63.04% | +1.18% | −156.81% | −2.94% | Murah tapi jebakan |

Cara membacanya:

- **Dua belas token tidak punya hari seperti itu.** Hasil mereka sama saja: RAY, JUP, ORCA, MPLX, PYTH, PRCL, MET, DRIFT, ORE, JTO, RENDER, dan KMNO (hari terbesar RENDER +4.30%, di bawah garis).
- **Penilaian PUMP dan DBR berubah.** Keduanya tampak negatif karena hari-hari lonjakan. Kalau lonjakan itu pelepasan token sungguhan, hasil yang diterbitkan tetap berlaku; kalau itu klasifikasi ulang, keduanya berbobot.
- **GEOD tetap negatif** (−2.94%, bukan −156.81%): sebagian besar dilusinya berasal dari satu hari, 30 Oktober 2026, ketika suplai beredarnya naik 61.1%.
- **CLOUD bergerak ke arah sebaliknya**: suplainya turun, naik, lalu turun lagi dalam tiga hari terpisah; tanpa hari-hari itu, CLOUD akan menunjukkan dilusi kecil, bukan nol.

Aplikasi langsung menampilkan peringatan untuk token mana pun yang lonjakan satu harinya melebihi 5%, jadi pembaca melihat catatan ini di samping angkanya.

---

## 8. Profil token: ke-16 token

Satu profil per token, sesuai urutan papan. Setiap profil menunjukkan hitungan lengkap dari masukan mentah sampai penilaian, fakta suplai dan onchain, ringkasan dua belas bulan terakhir, dan (dalam lipatan) setiap titik bulanan di balik grafik lembar detail. Semua angka berasal dari snapshot yang dicap; titik bulanan diambil pada 00:00 UTC setiap 30 hari ke belakang dari hari build, jadi titik terakhir (11 Desember, 00:00 UTC) bisa sedikit berbeda dari angka saat build (11 Desember, 17:33 UTC).

### 8.1 RAY · Raydium: Berbobot

Kategori di CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Yield Farming. [Situs](https://raydium.io/) · [CoinGecko](https://www.coingecko.com/en/coins/raydium) · [DefiLlama](https://defillama.com/protocol/raydium) · [Solana Explorer](https://explorer.solana.com/address/4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $1.1438 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $308.80M | Grafik dan waktu yang sama. Kolom papan menampilkan $308.47M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $5.77M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $23.40M | $5.77M × 365/90 |
| Suplai beredar 90 hari lalu | 269.74M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 269.96M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 224.8K (+0.08%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $1.04M | 224.8K × $1.1438 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $1.04M | max(0, $1.04M + $0) |
| Bersih untuk pemegang per tahun | $22.36M | $23.40M − $1.04M |
| Hasil di permukaan | 7.58% | $23.40M ÷ $308.80M |
| Hasil bersih | **+7.24%** | $22.36M ÷ $308.80M |
| P/E permukaan → Ballast | 13.2× → 13.8× | Kapitalisasi ÷ dibayar, lalu kapitalisasi ÷ bersih |
| Porsi pembayaran yang termakan | 4.5% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Berbobot** | hasil bersih +7.24% mencapai 3% atau lebih |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.05% pada 2026-09-29, di bawah batas peringatan 5%.
- Masih terkunci: FDV $634.15M lebih tinggi 105.6% dari kapitalisasi $308.47M (suplai maks 555.00M, total 555.00M, beredar 269.96M).
- Onchain (Solana mainnet, slot 480287435): mint `4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 555.00M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari +2.4% (2026-09-12) sampai +11.2% (2026-02-14) dan positif pada 13 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $27.34M ke $23.40M; suplai baru per tahun dari $1.23M ke $1.05M.

<details><summary>RAY: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.9606 | $258.03M | $27.34M | $1.23M | 10.6% | +10.1% |
| 2026-01-15 | $1.2311 | $330.67M | $22.95M | $2.44M | 6.9% | +6.2% |
| 2026-02-14 | $0.6208 | $166.94M | $21.13M | $2.38M | 12.7% | +11.2% |
| 2026-03-16 | $0.6294 | $169.11M | $18.65M | $230.9K | 11.0% | +10.9% |
| 2026-04-15 | $0.6463 | $173.65M | $14.91M | $264.0K | 8.6% | +8.4% |
| 2026-05-15 | $0.7923 | $213.09M | $11.88M | $230.3K | 5.6% | +5.5% |
| 2026-06-14 | $0.6135 | $165.11M | $9.32M | $1.00M | 5.6% | +5.0% |
| 2026-07-14 | $0.6651 | $179.12M | $8.08M | $1.66M | 4.5% | +3.6% |
| 2026-08-13 | $0.6340 | $170.86M | $7.05M | $1.40M | 4.1% | +3.3% |
| 2026-09-12 | $1.6688 | $450.14M | $15.01M | $4.30M | 3.3% | +2.4% |
| 2026-10-12 | $2.4103 | $650.46M | $27.35M | $5.37M | 4.2% | +3.4% |
| 2026-11-11 | $1.6253 | $438.77M | $29.95M | $2.96M | 6.8% | +6.1% |
| 2026-12-11 | $1.1529 | $311.24M | $23.40M | $1.05M | 7.5% | +7.2% |

</details>

### 8.2 JUP · Jupiter: Berbobot

Kategori di CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Perpetuals. [CoinGecko](https://www.coingecko.com/en/coins/jupiter-exchange-solana) · [DefiLlama](https://defillama.com/protocol/jupiter) · [Solana Explorer](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.1904 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $632.15M | Grafik dan waktu yang sama. Kolom papan menampilkan $630.19M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $8.45M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $34.25M | $8.45M × 365/90 |
| Suplai beredar 90 hari lalu | 3.319B | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 3.319B | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 0 (0.00%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $0 | 0 × $0.1904 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $0 | max(0, $0 + $0) |
| Bersih untuk pemegang per tahun | $34.25M | $34.25M − $0 |
| Hasil di permukaan | 5.42% | $34.25M ÷ $632.15M |
| Hasil bersih | **+5.42%** | $34.25M ÷ $632.15M |
| P/E permukaan → Ballast | 18.5× → 18.5× | Kapitalisasi ÷ dibayar, lalu kapitalisasi ÷ bersih |
| Porsi pembayaran yang termakan | 0.0% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Berbobot** | hasil bersih +5.42% mencapai 3% atau lebih |

- Suplai beredar turun 0 token (0.00%). Ballast tidak menghitung penurunan yang tidak dijelaskan oleh pembakaran sebagai keuntungan, jadi suplai baru nol dan hasil bersih sama dengan hasil di permukaan.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.00% pada 2026-09-27, di bawah batas peringatan 5%.
- Masih terkunci: FDV 1.30B lebih tinggi 106.7% dari kapitalisasi $630.19M (suplai maks 10.000B, total 6.861B, beredar 3.319B).
- Onchain (Solana mainnet, slot 480287423): mint `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 6.861B, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −33.3% (2026-04-15) sampai +10.2% (2025-12-16) dan positif pada 10 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $79.20M ke $34.25M; suplai baru per tahun dari $18.90M ke $0.

<details><summary>JUP: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.1893 | $593.83M | $79.20M | $18.90M | 13.3% | +10.2% |
| 2026-01-15 | $0.2324 | $741.50M | $60.90M | $25.00M | 8.2% | +4.8% |
| 2026-02-14 | $0.1536 | $498.11M | $61.26M | $15.52M | 12.3% | +9.2% |
| 2026-03-16 | $0.1639 | $573.31M | $53.29M | $239.61M | 9.3% | −32.5% |
| 2026-04-15 | $0.1652 | $586.67M | $45.86M | $241.50M | 7.8% | −33.3% |
| 2026-05-15 | $0.2246 | $745.85M | $32.77M | $69.62M | 4.4% | −4.9% |
| 2026-06-14 | $0.1737 | $576.70M | $30.83M | $0 | 5.3% | +5.3% |
| 2026-07-14 | $0.2070 | $687.22M | $31.80M | $0 | 4.6% | +4.6% |
| 2026-08-13 | $0.1706 | $566.38M | $26.24M | $0 | 4.6% | +4.6% |
| 2026-09-12 | $0.2452 | $813.88M | $27.17M | $0 | 3.3% | +3.3% |
| 2026-10-12 | $0.3639 | 1.21B | $25.30M | $0 | 2.1% | +2.1% |
| 2026-11-11 | $0.2541 | $843.55M | $28.40M | $0 | 3.4% | +3.4% |
| 2026-12-11 | $0.1943 | $644.80M | $34.25M | $0 | 5.3% | +5.3% |

</details>

### 8.3 ORCA · Orca: Berbobot

Kategori di CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Yield Farming. [Situs](https://www.orca.so/) · [CoinGecko](https://www.coingecko.com/en/coins/orca) · [DefiLlama](https://defillama.com/protocol/orca) · [Solana Explorer](https://explorer.solana.com/address/orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $1.0104 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $61.42M | Grafik dan waktu yang sama. Kolom papan menampilkan $61.21M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $723.8K | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $2.94M | $723.8K × 365/90 |
| Suplai beredar 90 hari lalu | 60.80M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 60.79M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | −11.4K (−0.02%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | −$46.8K | −11.4K × $1.0104 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $0 | max(0, −$46.8K + $0) |
| Bersih untuk pemegang per tahun | $2.94M | $2.94M − $0 |
| Hasil di permukaan | 4.78% | $2.94M ÷ $61.42M |
| Hasil bersih | **+4.78%** | $2.94M ÷ $61.42M |
| P/E permukaan → Ballast | 20.9× → 20.9× | Kapitalisasi ÷ dibayar, lalu kapitalisasi ÷ bersih |
| Porsi pembayaran yang termakan | 0.0% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Berbobot** | hasil bersih +4.78% mencapai 3% atau lebih |

- Suplai beredar turun 11.4K token (−0.02%). Ballast tidak menghitung penurunan yang tidak dijelaskan oleh pembakaran sebagai keuntungan, jadi suplai baru nol dan hasil bersih sama dengan hasil di permukaan.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.00% pada 2026-11-29, di bawah batas peringatan 5%.
- Masih terkunci: FDV $75.50M lebih tinggi 23.4% dari kapitalisasi $61.21M (suplai maks 100.00M, total 75.00M, beredar 60.80M).
- Onchain (Solana mainnet, slot 480287465): mint `orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE`, program SPL Token, otoritas mint **aktif** (token baru masih bisa dicetak), otoritas freeze tidak ada, suplai onchain 75.00M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −1.8% (2026-05-15) sampai +5.7% (2026-02-14) dan positif pada 11 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $2.83M ke $2.94M; suplai baru per tahun dari $467.2K ke $0.

<details><summary>ORCA: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $1.0567 | $63.47M | $2.83M | $467.2K | 4.5% | +3.7% |
| 2026-01-15 | $1.2116 | $72.89M | $2.57M | $151.7K | 3.5% | +3.3% |
| 2026-02-14 | $0.7922 | $47.66M | $2.78M | $74.1K | 5.8% | +5.7% |
| 2026-03-16 | $0.9592 | $57.71M | $2.96M | $373.2K | 5.1% | +4.5% |
| 2026-04-15 | $0.8859 | $53.86M | $2.75M | $2.31M | 5.1% | +0.8% |
| 2026-05-15 | $1.4468 | $87.97M | $2.15M | $3.76M | 2.4% | −1.8% |
| 2026-06-14 | $1.1482 | $69.81M | $1.90M | $2.99M | 2.7% | −1.6% |
| 2026-07-14 | $1.1366 | $69.10M | $1.98M | $0 | 2.9% | +2.9% |
| 2026-08-13 | $1.0259 | $62.37M | $1.74M | $0 | 2.8% | +2.8% |
| 2026-09-12 | $1.4658 | $89.12M | $2.60M | $0 | 2.9% | +2.9% |
| 2026-10-12 | $2.3527 | $143.04M | $3.74M | $0 | 2.6% | +2.6% |
| 2026-11-11 | $1.2701 | $77.22M | $4.19M | $0 | 5.4% | +5.4% |
| 2026-12-11 | $1.0021 | $60.93M | $2.94M | $0 | 4.8% | +4.8% |

</details>

### 8.4 MPLX · Metaplex: Berbobot

Kategori di CoinGecko: Gaming (GameFi), NFT, BNB Chain Ecosystem, Solana Ecosystem. [Situs](https://www.metaplex.com/) · [CoinGecko](https://www.coingecko.com/en/coins/metaplex) · [DefiLlama](https://defillama.com/protocol/metaplex) · [Solana Explorer](https://explorer.solana.com/address/METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.04130 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $19.43M | Grafik dan waktu yang sama. Kolom papan menampilkan $19.47M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $214.9K | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $871.5K | $214.9K × 365/90 |
| Suplai beredar 90 hari lalu | 470.50M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 470.62M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 122.7K (+0.03%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $20.6K | 122.7K × $0.04130 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $20.6K | max(0, $20.6K + $0) |
| Bersih untuk pemegang per tahun | $851.0K | $871.5K − $20.6K |
| Hasil di permukaan | 4.48% | $871.5K ÷ $19.43M |
| Hasil bersih | **+4.38%** | $851.0K ÷ $19.43M |
| P/E permukaan → Ballast | 22.3× → 22.8× | Kapitalisasi ÷ dibayar, lalu kapitalisasi ÷ bersih |
| Porsi pembayaran yang termakan | 2.4% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Berbobot** | hasil bersih +4.38% mencapai 3% atau lebih |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.46% pada 2026-10-20, di bawah batas peringatan 5%.
- Masih terkunci: FDV $41.37M lebih tinggi 112.5% dari kapitalisasi $19.47M (suplai maks 1.000B, total 1.000B, beredar 470.62M).
- Onchain (Solana mainnet, slot 480287498): mint `METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m`, program SPL Token, otoritas mint **aktif** (token baru masih bisa dicetak), otoritas freeze tidak ada, suplai onchain 999.98M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari +4.0% (2026-12-11) sampai +21.4% (2025-12-16) dan positif pada 13 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $8.73M ke $871.5K; suplai baru per tahun dari $0 ke $22.3K.

<details><summary>MPLX: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.07416 | $40.84M | $8.73M | $0 | 21.4% | +21.4% |
| 2026-01-15 | $0.05085 | $26.63M | $5.54M | $0 | 20.8% | +20.8% |
| 2026-02-14 | $0.02916 | $15.16M | $3.13M | $0 | 20.7% | +20.7% |
| 2026-03-16 | $0.03427 | $17.95M | $2.60M | $0 | 14.5% | +14.5% |
| 2026-04-15 | $0.02892 | $15.05M | $2.01M | $0 | 13.3% | +13.3% |
| 2026-05-15 | $0.02563 | $13.22M | $1.35M | $0 | 10.2% | +10.2% |
| 2026-06-14 | $0.01899 | $9.74M | $1.06M | $0 | 10.9% | +10.9% |
| 2026-07-14 | $0.02726 | $13.90M | $1.25M | $0 | 9.0% | +9.0% |
| 2026-08-13 | $0.02378 | $11.34M | $1.23M | $0 | 10.8% | +10.8% |
| 2026-09-12 | $0.03287 | $15.47M | $1.41M | $0 | 9.1% | +9.1% |
| 2026-10-12 | $0.04775 | $22.38M | $1.20M | $0 | 5.4% | +5.4% |
| 2026-11-11 | $0.06117 | $28.77M | $1.20M | $0 | 4.2% | +4.2% |
| 2026-12-11 | $0.04477 | $21.07M | $871.5K | $22.3K | 4.1% | +4.0% |

</details>

### 8.5 PYTH · Pyth Network: Muatan ringan

Kategori di CoinGecko: Infrastructure, Decentralized Finance (DeFi), Oracle, Analytics. [Situs](https://pyth.network/) · [CoinGecko](https://www.coingecko.com/en/coins/pyth-network) · [DefiLlama](https://defillama.com/protocol/pyth) · [Solana Explorer](https://explorer.solana.com/address/HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.04148 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $326.88M | Grafik dan waktu yang sama. Kolom papan menampilkan $326.35M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $1.91M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $7.74M | $1.91M × 365/90 |
| Suplai beredar 90 hari lalu | 7.875B | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 7.880B | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 5.15M (+0.07%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $867.1K | 5.15M × $0.04148 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $867.1K | max(0, $867.1K + $0) |
| Bersih untuk pemegang per tahun | $6.88M | $7.74M − $867.1K |
| Hasil di permukaan | 2.37% | $7.74M ÷ $326.88M |
| Hasil bersih | **+2.10%** | $6.88M ÷ $326.88M |
| P/E permukaan → Ballast | 42.2× → 47.5× | Kapitalisasi ÷ dibayar, lalu kapitalisasi ÷ bersih |
| Porsi pembayaran yang termakan | 11.2% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Muatan ringan** | hasil bersih +2.10% di atas 0% tetapi di bawah 3% |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.07% pada 2026-12-11, di bawah batas peringatan 5%.
- Masih terkunci: FDV $414.42M lebih tinggi 27.0% dari kapitalisasi $326.35M (suplai maks 10.000B, total 10.000B, beredar 7.875B).
- Onchain (Solana mainnet, slot 480287443): mint `HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 10.000B, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −109.4% (2026-07-14) sampai +2.4% (2026-12-11) dan positif pada 8 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $638.0K ke $7.74M; suplai baru per tahun dari $834.5K ke $0.

<details><summary>PYTH: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.05913 | $340.04M | $638.0K | $834.5K | 0.2% | −0.1% |
| 2026-01-15 | $0.06960 | $400.20M | $857.9K | $5.18M | 0.2% | −1.1% |
| 2026-02-14 | $0.04935 | $283.75M | $1.16M | $428.8K | 0.4% | +0.3% |
| 2026-03-16 | $0.04864 | $279.68M | $956.3K | $0 | 0.3% | +0.3% |
| 2026-04-15 | $0.04291 | $246.74M | $1.17M | $0 | 0.5% | +0.5% |
| 2026-05-15 | $0.05055 | $290.67M | $871.0K | $0 | 0.3% | +0.3% |
| 2026-06-14 | $0.03804 | $299.59M | $433.4K | $327.86M | 0.1% | −109.3% |
| 2026-07-14 | $0.04733 | $372.70M | $0 | $407.86M | 0.0% | −109.4% |
| 2026-08-13 | $0.04012 | $315.96M | $0 | $345.78M | 0.0% | −109.4% |
| 2026-09-12 | $0.05089 | $400.73M | $1.76M | $0 | 0.4% | +0.4% |
| 2026-10-12 | $0.07856 | $618.64M | $4.00M | $0 | 0.6% | +0.6% |
| 2026-11-11 | $0.06524 | $513.77M | $6.52M | $0 | 1.3% | +1.3% |
| 2026-12-11 | $0.04086 | $321.81M | $7.74M | $0 | 2.4% | +2.4% |

</details>

### 8.6 CLOUD · Sanctum: Terombang-ambing

Kategori di CoinGecko: Decentralized Finance (DeFi), Solana Ecosystem, Liquid Staking Governance Tokens, LSDFi. [Situs](https://www.sanctum.so/) · [CoinGecko](https://www.coingecko.com/en/coins/sanctum-2) · [DefiLlama](https://defillama.com/protocol/sanctum) · [Solana Explorer](https://explorer.solana.com/address/CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.04996 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $24.39M | Grafik dan waktu yang sama. Kolom papan menampilkan $24.39M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $0 | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $0 | $0 × 365/90 |
| Suplai beredar 90 hari lalu | 609.57M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 488.14M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | −121.43M (−19.92%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | −$24.60M | −121.43M × $0.04996 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $0 | max(0, −$24.60M + $0) |
| Bersih untuk pemegang per tahun | $0 | $0 − $0 |
| Hasil di permukaan | 0.00% | $0 ÷ $24.39M |
| Hasil bersih | **0.00%** | $0 ÷ $24.39M |
| P/E permukaan → Ballast | – → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | – | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Terombang-ambing** | hasil bersih 0.00% nol atau lebih rendah dan hasil di permukaan 0.00% di bawah 1% |

- Suplai beredar turun 121.43M token (−19.92%). Ballast tidak menghitung penurunan yang tidak dijelaskan oleh pembakaran sebagai keuntungan, jadi suplai baru nol dan hasil bersih sama dengan hasil di permukaan.
- DefiLlama tidak mencatat pendapatan pemegang untuk protokol ini di jendela tersebut, jadi hasil di permukaan 0% dan suplai baru apa pun membuat hasil bersih negatif.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: **17.58% pada 2026-10-12**. Lonjakan sebesar ini biasanya pelepasan vesting dan kadang perubahan cara CoinGecko mengelompokkan suplai; lembar detail menampilkan peringatan.
- Masih terkunci: FDV $36.47M lebih tinggi 49.5% dari kapitalisasi $24.39M (suplai maks 1.000B, total 729.96M, beredar 488.16M).
- Onchain (Solana mainnet, slot 480287523): mint `CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 729.96M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −37.2% (2025-12-16) sampai 0.0% (2026-11-11) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $0 ke $0; suplai baru per tahun dari $16.41M ke $0.

<details><summary>CLOUD: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.08578 | $44.13M | $0 | $16.41M | 0.0% | −37.2% |
| 2026-01-15 | $0.06916 | $36.32M | $0 | $8.84M | 0.0% | −24.4% |
| 2026-02-14 | $0.04171 | $22.34M | $0 | $5.22M | 0.0% | −23.4% |
| 2026-03-16 | $0.03810 | $20.81M | $0 | $4.90M | 0.0% | −23.6% |
| 2026-04-15 | $0.02205 | $12.28M | $0 | $2.83M | 0.0% | −23.1% |
| 2026-05-15 | $0.02351 | $13.34M | $0 | $3.02M | 0.0% | −22.6% |
| 2026-06-14 | $0.01311 | $7.58M | $0 | $1.68M | 0.0% | −22.2% |
| 2026-07-14 | $0.01967 | $11.58M | $0 | $2.53M | 0.0% | −21.8% |
| 2026-08-13 | $0.02188 | $13.11M | $0 | $2.81M | 0.0% | −21.4% |
| 2026-09-12 | $0.03902 | $23.78M | $0 | $5.01M | 0.0% | −21.1% |
| 2026-10-12 | $0.06947 | $42.44M | $0 | $6.31M | 0.0% | −14.9% |
| 2026-11-11 | $0.04382 | $21.73M | $0 | $0 | 0.0% | 0.0% |
| 2026-12-11 | $0.05207 | $25.42M | $0 | $0 | 0.0% | 0.0% |

</details>

### 8.7 PRCL · Parcl: Terombang-ambing

Kategori di CoinGecko: Tokenized Real Estate, Decentralized Finance (DeFi), Tokenized Assets, Derivatives. [Situs](https://www.parcl.co) · [CoinGecko](https://www.coingecko.com/en/coins/parcl) · [DefiLlama](https://defillama.com/protocol/parcl) · [Solana Explorer](https://explorer.solana.com/address/4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.004031 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $3.68M | Grafik dan waktu yang sama. Kolom papan menampilkan $3.67M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $0 | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $0 | $0 × 365/90 |
| Suplai beredar 90 hari lalu | 904.70M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 913.27M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 8.57M (+0.95%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $140.1K | 8.57M × $0.004031 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $140.1K | max(0, $140.1K + $0) |
| Bersih untuk pemegang per tahun | −$140.1K | $0 − $140.1K |
| Hasil di permukaan | 0.00% | $0 ÷ $3.68M |
| Hasil bersih | **−3.81%** | −$140.1K ÷ $3.68M |
| P/E permukaan → Ballast | – → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | – | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Terombang-ambing** | hasil bersih −3.81% nol atau lebih rendah dan hasil di permukaan 0.00% di bawah 1% |

- DefiLlama tidak mencatat pendapatan pemegang untuk protokol ini di jendela tersebut, jadi hasil di permukaan 0% dan suplai baru apa pun membuat hasil bersih negatif.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.32% pada 2026-10-17, di bawah batas peringatan 5%.
- Masih terkunci: FDV $4.02M lebih tinggi 9.5% dari kapitalisasi $3.67M (suplai maks 1.000B, total 999.99M, beredar 913.27M).
- Onchain (Solana mainnet, slot 480287535): mint `4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs`, program SPL Token, otoritas mint **aktif** (token baru masih bisa dicetak), otoritas freeze tidak ada, suplai onchain 999.99M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −201.0% (2026-07-14) sampai 0.0% (2026-10-12) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $0 ke $0; suplai baru per tahun dari $2.23M ke $142.8K.

<details><summary>PRCL: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.02071 | $9.40M | $0 | $2.23M | 0.0% | −23.7% |
| 2026-01-15 | $0.02926 | $13.93M | $0 | $4.95M | 0.0% | −35.6% |
| 2026-02-14 | $0.02162 | $10.47M | $0 | $2.66M | 0.0% | −25.4% |
| 2026-03-16 | $0.01702 | $8.55M | $0 | $3.35M | 0.0% | −39.2% |
| 2026-04-15 | $0.01386 | $6.99M | $0 | $1.60M | 0.0% | −22.9% |
| 2026-05-15 | $0.01379 | $7.17M | $0 | $2.00M | 0.0% | −27.9% |
| 2026-06-14 | $0.008007 | $4.31M | $0 | $1.18M | 0.0% | −27.3% |
| 2026-07-14 | $0.006397 | $6.40M | $0 | $12.85M | 0.0% | −201.0% |
| 2026-08-13 | $0.005121 | $4.61M | $0 | $7.88M | 0.0% | −171.2% |
| 2026-09-12 | $0.005759 | $5.21M | $0 | $8.55M | 0.0% | −164.1% |
| 2026-10-12 | $0.006163 | $5.59M | $0 | $0 | 0.0% | 0.0% |
| 2026-11-11 | $0.005712 | $5.21M | $0 | $283.4K | 0.0% | −5.4% |
| 2026-12-11 | $0.004108 | $3.75M | $0 | $142.8K | 0.0% | −3.8% |

</details>

### 8.8 MET · Meteora: Murah tapi jebakan

Kategori di CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, Decentralized Finance (DeFi), Solana Ecosystem. [Situs](https://www.meteora.ag/) · [CoinGecko](https://www.coingecko.com/en/coins/meteora) · [DefiLlama](https://defillama.com/protocol/meteora) · [Solana Explorer](https://explorer.solana.com/address/METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.1670 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $95.55M | Grafik dan waktu yang sama. Kolom papan menampilkan $95.48M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $1.54M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $6.24M | $1.54M × 365/90 |
| Suplai beredar 90 hari lalu | 550.90M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 572.25M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 21.34M (+3.87%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $14.45M | 21.34M × $0.1670 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $14.45M | max(0, $14.45M + $0) |
| Bersih untuk pemegang per tahun | −$8.22M | $6.24M − $14.45M |
| Hasil di permukaan | 6.53% | $6.24M ÷ $95.55M |
| Hasil bersih | **−8.60%** | −$8.22M ÷ $95.55M |
| P/E permukaan → Ballast | 15.3× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 231.7% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Murah tapi jebakan** | hasil bersih −8.60% nol atau lebih rendah, sementara hasil di permukaan 6.53% mencapai 1% atau lebih |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.87% pada 2026-09-26, di bawah batas peringatan 5%.
- Masih terkunci: FDV $166.38M lebih tinggi 74.3% dari kapitalisasi $95.48M (suplai maks 1.000B, total 997.72M, beredar 572.54M).
- Onchain (Solana mainnet, slot 480287461): mint `METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 997.72M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 11 titik bulanan dengan jendela 90 hari penuh, dari 2026-02-14 sampai 2026-12-11. Hasil bersih bergerak dari −353.0% (2026-08-13) sampai +35.5% (2026-05-15) dan positif pada 2 dari 11 titik. Pembayaran ke pemegang per tahun bergerak dari $22.63M ke $6.24M; suplai baru per tahun dari $19.37M ke $14.81M.

<details><summary>MET: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2026-02-14 | $0.2223 | $111.04M | $22.63M | $19.37M | 20.4% | +2.9% |
| 2026-03-16 | $0.1627 | $82.44M | $0 | $14.80M | 0.0% | −18.0% |
| 2026-04-15 | $0.1344 | $69.07M | $3.81M | $11.81M | 5.5% | −11.6% |
| 2026-05-15 | $0.1603 | $11.30M | $4.02M | $0 | 35.5% | +35.5% |
| 2026-06-14 | $0.1051 | $55.65M | $4.02M | $9.68M | 7.2% | −10.2% |
| 2026-07-14 | $0.1473 | $79.02M | $204.6K | $13.55M | 0.3% | −16.9% |
| 2026-08-13 | $0.1574 | $85.61M | $0 | $302.19M | 0.0% | −353.0% |
| 2026-09-12 | $0.2311 | $127.30M | $771.7K | $20.21M | 0.6% | −15.3% |
| 2026-10-12 | $0.4240 | $236.62M | $3.61M | $37.08M | 1.5% | −14.1% |
| 2026-11-11 | $0.2972 | $167.99M | $5.51M | $25.88M | 3.3% | −12.1% |
| 2026-12-11 | $0.1688 | $96.66M | $6.24M | $14.81M | 6.5% | −8.9% |

</details>

### 8.9 DRIFT · Drift: Terombang-ambing

Kategori di CoinGecko: Decentralized Finance (DeFi), Derivatives, Prediction Markets, Perpetuals. [Situs](https://app.drift.trade/) · [CoinGecko](https://www.coingecko.com/en/coins/drift-protocol) · [DefiLlama](https://defillama.com/protocol/drift) · [Solana Explorer](https://explorer.solana.com/address/DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.007183 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $5.27M | Grafik dan waktu yang sama. Kolom papan menampilkan $5.26M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $0 | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $0 | $0 × 365/90 |
| Suplai beredar 90 hari lalu | 715.23M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 733.70M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 18.47M (+2.58%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $537.9K | 18.47M × $0.007183 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $537.9K | max(0, $537.9K + $0) |
| Bersih untuk pemegang per tahun | −$537.9K | $0 − $537.9K |
| Hasil di permukaan | 0.00% | $0 ÷ $5.27M |
| Hasil bersih | **−10.21%** | −$537.9K ÷ $5.27M |
| P/E permukaan → Ballast | – → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | – | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Terombang-ambing** | hasil bersih −10.21% nol atau lebih rendah dan hasil di permukaan 0.00% di bawah 1% |

- DefiLlama tidak mencatat pendapatan pemegang untuk protokol ini di jendela tersebut, jadi hasil di permukaan 0% dan suplai baru apa pun membuat hasil bersih negatif.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 2.35% pada 2026-10-20, di bawah batas peringatan 5%.
- Masih terkunci: FDV $7.17M lebih tinggi 36.2% dari kapitalisasi $5.26M (suplai maks 1.000B, total 1.000B, beredar 734.09M).
- Onchain (Solana mainnet, slot 480287509): mint `DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 1000.00M, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −297.1% (2026-06-14) sampai 0.0% (2026-03-16) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $0 ke $0; suplai baru per tahun dari $36.61M ke $532.6K.

<details><summary>DRIFT: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.1679 | $70.16M | $0 | $36.61M | 0.0% | −52.2% |
| 2026-01-15 | $0.1828 | $107.48M | $0 | $153.24M | 0.0% | −142.6% |
| 2026-02-14 | $0.1164 | $67.59M | $0 | $90.90M | 0.0% | −134.5% |
| 2026-03-16 | $0.1285 | $21.00M | $0 | $0 | 0.0% | 0.0% |
| 2026-04-15 | $0.05562 | $34.01M | $0 | $5.29M | 0.0% | −15.6% |
| 2026-05-15 | $0.04808 | $29.40M | $0 | $5.97M | 0.0% | −20.3% |
| 2026-06-14 | $0.01639 | $10.02M | $0 | $29.78M | 0.0% | −297.1% |
| 2026-07-14 | $0.01294 | $7.91M | $0 | $0 | 0.0% | 0.0% |
| 2026-08-13 | $0.01135 | $8.12M | $0 | $4.78M | 0.0% | −58.8% |
| 2026-09-12 | $0.01146 | $8.20M | $0 | $4.82M | 0.0% | −58.8% |
| 2026-10-12 | $0.01807 | $13.12M | $0 | $8.40M | 0.0% | −64.0% |
| 2026-11-11 | $0.01194 | $8.77M | $0 | $913.6K | 0.0% | −10.4% |
| 2026-12-11 | $0.006964 | $5.11M | $0 | $532.6K | 0.0% | −10.4% |

</details>

### 8.10 ORE · ORE: Murah tapi jebakan

Kategori di CoinGecko: Decentralized Finance (DeFi), Solana Ecosystem, Mobile Mining. [Situs](https://ore.supply/) · [CoinGecko](https://www.coingecko.com/en/coins/ore) · [DefiLlama](https://defillama.com/protocol/ore-protocol) · [Solana Explorer](https://explorer.solana.com/address/oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $72.1571 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $38.18M | Grafik dan waktu yang sama. Kolom papan menampilkan $38.17M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $9.81M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $39.80M | $9.81M × 365/90 |
| Suplai beredar 90 hari lalu | 490.5K | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 529.2K | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 38.6K (+7.87%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $11.30M | 38.6K × $72.1571 × 365/90 |
| Porsi bakar | 90% | Dari `lib/universe.mjs` |
| Dibakar per tahun, ditambahkan kembali | $35.82M | 90% × $39.80M |
| Suplai baru per tahun (dilusi) | $47.12M | max(0, $11.30M + $35.82M) |
| Bersih untuk pemegang per tahun | −$7.32M | $39.80M − $47.12M |
| Hasil di permukaan | 104.24% | $39.80M ÷ $38.18M |
| Hasil bersih | **−19.17%** | −$7.32M ÷ $38.18M |
| P/E permukaan → Ballast | 1.0× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 118.4% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Murah tapi jebakan** | hasil bersih −19.17% nol atau lebih rendah, sementara hasil di permukaan 104.24% mencapai 1% atau lebih |

- ORE mengubur 90% ORE yang dibeli kembali dan mengirim 10% ke staker, jadi 90% pendapatan pemegang dihitung sebagai dibakar.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.19% pada 2026-10-13, di bawah batas peringatan 5%.
- Masih terkunci: FDV $38.17M lebih tinggi 0.0% dari kapitalisasi $38.17M (suplai maks 3.00M, total 529.2K, beredar 529.2K).
- Onchain (Solana mainnet, slot 480287431): mint `oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp`, program SPL Token, otoritas mint **aktif** (token baru masih bisa dicetak), otoritas freeze tidak ada, suplai onchain 529.2K, +0.01% dibanding total suplai CoinGecko.
- Dua belas bulan: 11 titik bulanan dengan jendela 90 hari penuh, dari 2026-02-14 sampai 2026-12-11. Hasil bersih bergerak dari −24.1% (2026-11-11) sampai +2.4% (2026-02-14) dan positif pada 1 dari 11 titik. Pembayaran ke pemegang per tahun bergerak dari $52.92M ke $39.80M; suplai baru per tahun dari $52.15M ke $46.50M.

<details><summary>ORE: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2026-02-14 | $75.1791 | $32.22M | $52.92M | $52.15M | 164.3% | +2.4% |
| 2026-03-16 | $57.8365 | $25.45M | $39.09M | $41.00M | 153.6% | −7.5% |
| 2026-04-15 | $47.5279 | $21.37M | $29.22M | $31.65M | 136.7% | −11.4% |
| 2026-05-15 | $75.1387 | $34.44M | $25.05M | $31.60M | 72.7% | −19.0% |
| 2026-06-14 | $71.9435 | $33.62M | $29.79M | $34.74M | 88.6% | −14.7% |
| 2026-07-14 | $82.1091 | $39.10M | $35.33M | $40.62M | 90.4% | −13.5% |
| 2026-08-13 | $65.5315 | $31.49M | $36.11M | $38.39M | 114.7% | −7.3% |
| 2026-09-12 | $78.1293 | $38.33M | $32.43M | $36.57M | 84.6% | −10.8% |
| 2026-10-12 | $119.8913 | $60.60M | $33.13M | $44.02M | 54.7% | −18.0% |
| 2026-11-11 | $100.8092 | $52.54M | $40.16M | $52.80M | 76.4% | −24.1% |
| 2026-12-11 | $68.7886 | $36.38M | $39.80M | $46.50M | 109.4% | −18.4% |

</details>

### 8.11 JTO · Jito: Terombang-ambing

Kategori di CoinGecko: Decentralized Finance (DeFi), Solana Ecosystem, Liquid Staking Governance Tokens, Multicoin Capital Portfolio. [Situs](https://www.jito.network/) · [CoinGecko](https://www.coingecko.com/en/coins/jito-governance-token) · [DefiLlama](https://defillama.com/protocol/jito) · [Solana Explorer](https://explorer.solana.com/address/jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.1570 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $86.75M | Grafik dan waktu yang sama. Kolom papan menampilkan $86.65M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $175.5K | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $711.8K | $175.5K × 365/90 |
| Suplai beredar 90 hari lalu | 520.05M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 552.48M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 32.43M (+6.24%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $20.65M | 32.43M × $0.1570 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $20.65M | max(0, $20.65M + $0) |
| Bersih untuk pemegang per tahun | −$19.94M | $711.8K − $20.65M |
| Hasil di permukaan | 0.82% | $711.8K ÷ $86.75M |
| Hasil bersih | **−22.98%** | −$19.94M ÷ $86.75M |
| P/E permukaan → Ballast | 121.9× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 2900.9% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Terombang-ambing** | hasil bersih −22.98% nol atau lebih rendah dan hasil di permukaan 0.82% di bawah 1% |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.09% pada 2026-10-03, di bawah batas peringatan 5%.
- Masih terkunci: FDV $156.89M lebih tinggi 81.1% dari kapitalisasi $86.65M (suplai maks –, total 1.000B, beredar 552.30M).
- Onchain (Solana mainnet, slot 480287475): mint `jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 985.84M, −1.42% dibanding total suplai CoinGecko. Mint di Solana memegang lebih sedikit dari total CoinGecko; sisanya biasanya ada di chain lain atau belum dijembatani.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −33.9% (2026-01-15) sampai −22.9% (2026-12-11) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $0 ke $711.8K; suplai baru per tahun dari $49.92M ke $20.33M.

<details><summary>JTO: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.3597 | $148.32M | $0 | $49.92M | 0.0% | −33.7% |
| 2026-01-15 | $0.4548 | $193.07M | $0 | $65.36M | 0.0% | −33.9% |
| 2026-02-14 | $0.2674 | $116.72M | $0 | $38.30M | 0.0% | −32.8% |
| 2026-03-16 | $0.2871 | $128.60M | $0 | $41.52M | 0.0% | −32.3% |
| 2026-04-15 | $0.3100 | $142.38M | $0 | $43.72M | 0.0% | −30.7% |
| 2026-05-15 | $0.5134 | $241.60M | $0 | $71.01M | 0.0% | −29.4% |
| 2026-06-14 | $0.5443 | $262.69M | $9.69 | $76.47M | 0.0% | −29.1% |
| 2026-07-14 | $0.6430 | $320.15M | $971.99 | $100.64M | 0.0% | −31.4% |
| 2026-08-13 | $0.5624 | $286.33M | $53.4K | $87.77M | 0.0% | −30.6% |
| 2026-09-12 | $0.4379 | $227.76M | $652.7K | $66.56M | 0.3% | −28.9% |
| 2026-10-12 | $0.5657 | $300.52M | $896.3K | $76.46M | 0.3% | −25.1% |
| 2026-11-11 | $0.3338 | $180.97M | $1.28M | $44.80M | 0.7% | −24.0% |
| 2026-12-11 | $0.1554 | $85.85M | $711.8K | $20.33M | 0.8% | −22.9% |

</details>

### 8.12 RENDER · Render: Terombang-ambing

Kategori di CoinGecko: Artificial Intelligence (AI), NFT, Metaverse, Solana Ecosystem. [Situs](https://renderfoundation.com) · [CoinGecko](https://www.coingecko.com/en/coins/render-token) · [DefiLlama](https://defillama.com/protocol/render-network-bme) · [Solana Explorer](https://explorer.solana.com/address/rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $1.0568 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $588.37M | Grafik dan waktu yang sama. Kolom papan menampilkan $587.68M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $1.38M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $5.61M | $1.38M × 365/90 |
| Suplai beredar 90 hari lalu | 518.78M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 556.72M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 37.94M (+7.31%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $162.63M | 37.94M × $1.0568 × 365/90 |
| Porsi bakar | 100% | Dari `lib/universe.mjs` |
| Dibakar per tahun, ditambahkan kembali | $5.61M | 100% × $5.61M |
| Suplai baru per tahun (dilusi) | $168.24M | max(0, $162.63M + $5.61M) |
| Bersih untuk pemegang per tahun | −$162.63M | $5.61M − $168.24M |
| Hasil di permukaan | 0.95% | $5.61M ÷ $588.37M |
| Hasil bersih | **−27.64%** | −$162.63M ÷ $588.37M |
| P/E permukaan → Ballast | 104.8× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 2997.8% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Terombang-ambing** | hasil bersih −27.64% nol atau lebih rendah dan hasil di permukaan 0.95% di bawah 1% |

- Render memakai keseimbangan bakar-cetak (burn-mint equilibrium): biaya pekerjaan membakar RENDER, jadi seluruh pendapatan pemegang dihitung sebagai dibakar.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 4.30% pada 2026-11-12, di bawah batas peringatan 5%.
- Masih terkunci: FDV $593.73M lebih tinggi 1.0% dari kapitalisasi $587.68M (suplai maks 644.17M, total 562.36M, beredar 556.63M).
- Onchain (Solana mainnet, slot 480287452): mint `rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof`, program SPL Token, otoritas mint **aktif** (token baru masih bisa dicetak), otoritas freeze ada, suplai onchain 487.39M, −13.33% dibanding total suplai CoinGecko. Mint di Solana memegang lebih sedikit dari total CoinGecko; sisanya biasanya ada di chain lain atau belum dijembatani.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −27.6% (2026-12-11) sampai 0.0% (2026-06-14) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $1.85M ke $5.61M; suplai baru per tahun dari $3.39M ke $170.36M.

<details><summary>RENDER: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $1.4068 | $729.58M | $1.85M | $3.39M | 0.3% | −0.2% |
| 2026-01-15 | $2.2682 | 1.18B | $1.87M | $2.78M | 0.2% | −0.1% |
| 2026-02-14 | $1.3741 | $712.76M | $1.60M | $3.00M | 0.2% | −0.2% |
| 2026-03-16 | $1.8993 | $985.25M | $1.58M | $2.60M | 0.2% | −0.1% |
| 2026-04-15 | $1.8318 | $950.25M | $2.02M | $2.54M | 0.2% | −0.1% |
| 2026-05-15 | $1.8989 | $985.07M | $1.95M | $2.17M | 0.2% | 0.0% |
| 2026-06-14 | $1.7720 | $919.19M | $1.78M | $1.78M | 0.2% | 0.0% |
| 2026-07-14 | $1.4910 | $773.51M | $1.08M | $1.25M | 0.1% | 0.0% |
| 2026-08-13 | $1.2534 | $650.21M | $1.31M | $1.46M | 0.2% | 0.0% |
| 2026-09-12 | $1.3904 | $721.28M | $1.70M | $1.89M | 0.2% | 0.0% |
| 2026-10-12 | $1.9958 | 1.04B | $2.24M | $2.28M | 0.2% | 0.0% |
| 2026-11-11 | $1.6124 | $860.29M | $4.68M | $101.23M | 0.5% | −11.2% |
| 2026-12-11 | $1.0732 | $597.39M | $5.61M | $170.36M | 0.9% | −27.6% |

</details>

### 8.13 DBR · deBridge: Murah tapi jebakan

Kategori di CoinGecko: Solana Ecosystem, Bridge Governance Tokens, Cross-chain Communication, Intent. [Situs](https://debridge.com) · [CoinGecko](https://www.coingecko.com/en/coins/debridge) · [DefiLlama](https://defillama.com/protocol/debridge) · [Solana Explorer](https://explorer.solana.com/address/DBRiDgJAMsM95moTzJs7M9LnkGErpbv9v6CUR1DXnUu5)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.01320 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $86.22M | Grafik dan waktu yang sama. Kolom papan menampilkan $86.22M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $1.15M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $4.66M | $1.15M × 365/90 |
| Suplai beredar 90 hari lalu | 5.929B | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 6.533B | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 604.45M (+10.20%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $32.35M | 604.45M × $0.01320 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $32.35M | max(0, $32.35M + $0) |
| Bersih untuk pemegang per tahun | −$27.69M | $4.66M − $32.35M |
| Hasil di permukaan | 5.41% | $4.66M ÷ $86.22M |
| Hasil bersih | **−32.11%** | −$27.69M ÷ $86.22M |
| P/E permukaan → Ballast | 18.5× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 693.9% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Murah tapi jebakan** | hasil bersih −32.11% nol atau lebih rendah, sementara hasil di permukaan 5.41% mencapai 1% atau lebih |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: **10.18% pada 2026-10-20**. Lonjakan sebesar ini biasanya pelepasan vesting dan kadang perubahan cara CoinGecko mengelompokkan suplai; lembar detail menampilkan peringatan.
- Masih terkunci: FDV $131.99M lebih tinggi 53.1% dari kapitalisasi $86.22M (suplai maks 10.000B, total 10.000B, beredar 6.532B).
- Onchain (Solana mainnet, slot 480287489): mint `DBRiDgJAMsM95moTzJs7M9LnkGErpbv9v6CUR1DXnUu5`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 10.000B, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −48.8% (2026-01-15) sampai −31.5% (2026-11-11) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $14.51M ke $4.66M; suplai baru per tahun dari $50.86M ke $32.14M.

<details><summary>DBR: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.02098 | $86.28M | $14.51M | $50.86M | 16.8% | −42.1% |
| 2026-01-15 | $0.01785 | $73.52M | $8.14M | $44.00M | 11.1% | −48.8% |
| 2026-02-14 | $0.01590 | $75.07M | $7.56M | $39.14M | 10.1% | −42.1% |
| 2026-03-16 | $0.01647 | $77.74M | $7.28M | $40.70M | 9.4% | −43.0% |
| 2026-04-15 | $0.01383 | $65.32M | $7.36M | $33.86M | 11.3% | −40.6% |
| 2026-05-15 | $0.01417 | $75.45M | $5.83M | $34.68M | 7.7% | −38.2% |
| 2026-06-14 | $0.01581 | $84.21M | $6.06M | $38.71M | 7.2% | −38.8% |
| 2026-07-14 | $0.01624 | $86.47M | $6.81M | $39.75M | 7.9% | −38.1% |
| 2026-08-13 | $0.01495 | $88.64M | $6.22M | $36.60M | 7.0% | −34.3% |
| 2026-09-12 | $0.01535 | $90.98M | $5.94M | $37.56M | 6.5% | −34.8% |
| 2026-10-12 | $0.01940 | $114.99M | $4.92M | $47.48M | 4.3% | −37.0% |
| 2026-11-11 | $0.01306 | $85.34M | $5.08M | $31.98M | 6.0% | −31.5% |
| 2026-12-11 | $0.01313 | $85.78M | $4.66M | $32.14M | 5.4% | −32.0% |

</details>

### 8.14 KMNO · Kamino: Terombang-ambing

Kategori di CoinGecko: Decentralized Finance (DeFi), Lending/Borrowing Protocols, Solana Ecosystem, Binance Alpha Spotlight. [Situs](https://kamino.com/) · [CoinGecko](https://www.coingecko.com/en/coins/kamino) · [DefiLlama](https://defillama.com/protocol/kamino) · [Solana Explorer](https://explorer.solana.com/address/KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.01852 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $114.64M | Grafik dan waktu yang sama. Kolom papan menampilkan $114.57M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $0 | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $0 | $0 × 365/90 |
| Suplai beredar 90 hari lalu | 5.510B | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 6.190B | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 680.30M (+12.35%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $51.10M | 680.30M × $0.01852 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $51.10M | max(0, $51.10M + $0) |
| Bersih untuk pemegang per tahun | −$51.10M | $0 − $51.10M |
| Hasil di permukaan | 0.00% | $0 ÷ $114.64M |
| Hasil bersih | **−44.57%** | −$51.10M ÷ $114.64M |
| P/E permukaan → Ballast | – → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | – | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Terombang-ambing** | hasil bersih −44.57% nol atau lebih rendah dan hasil di permukaan 0.00% di bawah 1% |

- DefiLlama tidak mencatat pendapatan pemegang untuk protokol ini di jendela tersebut, jadi hasil di permukaan 0% dan suplai baru apa pun membuat hasil bersih negatif.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: 0.14% pada 2026-09-14, di bawah batas peringatan 5%.
- Masih terkunci: FDV $184.93M lebih tinggi 61.4% dari kapitalisasi $114.57M (suplai maks 10.000B, total 10.000B, beredar 6.195B).
- Onchain (Solana mainnet, slot 480287503): mint `KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS`, program SPL Token, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 10.000B, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −79.1% (2025-12-16) sampai −44.4% (2026-12-11) dan positif pada 0 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $0 ke $0; suplai baru per tahun dari $163.32M ke $50.41M.

<details><summary>KMNO: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.05943 | $206.52M | $0 | $163.32M | 0.0% | −79.1% |
| 2026-01-15 | $0.05498 | $203.52M | $0 | $151.97M | 0.0% | −74.7% |
| 2026-02-14 | $0.02940 | $115.48M | $0 | $80.14M | 0.0% | −69.4% |
| 2026-03-16 | $0.02189 | $90.90M | $0 | $60.19M | 0.0% | −66.2% |
| 2026-04-15 | $0.02002 | $87.70M | $0 | $55.07M | 0.0% | −62.8% |
| 2026-05-15 | $0.02278 | $104.91M | $0 | $62.64M | 0.0% | −59.7% |
| 2026-06-14 | $0.01765 | $85.29M | $0 | $48.55M | 0.0% | −56.9% |
| 2026-07-14 | $0.01844 | $93.24M | $0 | $50.70M | 0.0% | −54.4% |
| 2026-08-13 | $0.01814 | $95.87M | $0 | $49.90M | 0.0% | −52.0% |
| 2026-09-12 | $0.02528 | $139.28M | $0 | $69.52M | 0.0% | −49.9% |
| 2026-10-12 | $0.03797 | $217.78M | $0 | $104.42M | 0.0% | −47.9% |
| 2026-11-11 | $0.03217 | $191.76M | $0 | $88.45M | 0.0% | −46.1% |
| 2026-12-11 | $0.01833 | $113.42M | $0 | $50.41M | 0.0% | −44.4% |

</details>

### 8.15 PUMP · Pump.fun: Murah tapi jebakan

Kategori di CoinGecko: Decentralized Exchange (DEX), Exchange-based Tokens, SocialFi, Decentralized Finance (DeFi). [Situs](https://pump.fun/board) · [CoinGecko](https://www.coingecko.com/en/coins/pump-fun) · [DefiLlama](https://defillama.com/protocol/pump) · [Solana Explorer](https://explorer.solana.com/address/pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.002316 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $809.91M | Grafik dan waktu yang sama. Kolom papan menampilkan $809.62M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $65.97M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $267.54M | $65.97M × 365/90 |
| Suplai beredar 90 hari lalu | 281.321B | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 349.725B | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 68.404B (+24.32%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $642.45M | 68.404B × $0.002316 × 365/90 |
| Porsi bakar | 0% | Tidak ada bakar: buyback disimpan atau dibagikan |
| Dibakar per tahun, ditambahkan kembali | $0 | 0 |
| Suplai baru per tahun (dilusi) | $642.45M | max(0, $642.45M + $0) |
| Bersih untuk pemegang per tahun | −$374.91M | $267.54M − $642.45M |
| Hasil di permukaan | 33.03% | $267.54M ÷ $809.91M |
| Hasil bersih | **−46.29%** | −$374.91M ÷ $809.91M |
| P/E permukaan → Ballast | 3.0× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 240.1% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Murah tapi jebakan** | hasil bersih −46.29% nol atau lebih rendah, sementara hasil di permukaan 33.03% mencapai 1% atau lebih |

- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: **36.68% pada 2026-11-20**. Lonjakan sebesar ini biasanya pelepasan vesting dan kadang perubahan cara CoinGecko mengelompokkan suplai; lembar detail menampilkan peringatan.
- Masih terkunci: FDV 1.89B lebih tinggi 133.8% dari kapitalisasi $809.62M (suplai maks 1000.000B, total 817.585B, beredar 349.725B).
- Onchain (Solana mainnet, slot 480287418): mint `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn`, program Token-2022, otoritas mint **dicabut** (tidak ada token baru yang bisa dicetak onchain), otoritas freeze tidak ada, suplai onchain 817.573B, 0.00% dibanding total suplai CoinGecko.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −132.8% (2026-10-12) sampai +74.8% (2026-04-15) dan positif pada 8 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $433.32M ke $267.54M; suplai baru per tahun dari $0 ke $662.45M.

<details><summary>PUMP: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.002519 | $756.76M | $433.32M | $0 | 57.3% | +57.3% |
| 2026-01-15 | $0.002804 | $796.61M | $397.61M | $0 | 49.9% | +49.9% |
| 2026-02-14 | $0.002087 | $555.84M | $369.95M | $0 | 66.6% | +66.6% |
| 2026-03-16 | $0.001954 | $505.50M | $351.17M | $0 | 69.5% | +69.5% |
| 2026-04-15 | $0.001831 | $449.34M | $336.09M | $0 | 74.8% | +74.8% |
| 2026-05-15 | $0.001886 | $432.64M | $303.06M | $0 | 70.0% | +70.0% |
| 2026-06-14 | $0.001539 | $340.67M | $245.66M | $0 | 72.1% | +72.1% |
| 2026-07-14 | $0.001479 | $314.20M | $194.46M | $0 | 61.9% | +61.9% |
| 2026-08-13 | $0.002751 | $725.62M | $181.95M | $383.33M | 25.1% | −27.8% |
| 2026-09-12 | $0.003586 | 1.01B | $232.70M | $871.87M | 23.1% | −63.4% |
| 2026-10-12 | $0.005625 | 1.89B | $298.56M | 2.80B | 15.8% | −132.8% |
| 2026-11-11 | $0.003503 | 1.17B | $311.01M | 1.01B | 26.5% | −59.4% |
| 2026-12-11 | $0.002383 | $833.82M | $267.54M | $662.45M | 32.1% | −47.4% |

</details>

### 8.16 GEOD · Geodnet: Murah tapi jebakan

Kategori di CoinGecko: Gaming (GameFi), Solana Ecosystem, Polygon Ecosystem, Play To Earn. [Situs](https://geodnet.com/) · [CoinGecko](https://www.coingecko.com/en/coins/geodnet) · [DefiLlama](https://defillama.com/protocol/geodnet) · [Solana Explorer](https://explorer.solana.com/address/7JA5eZdCzztSfQbJvS8aVVxMFfd81Rs9VvwnocV1mKHu)

| Langkah | Nilai | Cara menghitung |
|---|---:|---|
| Harga saat build | $0.1905 | `market_chart` CoinGecko, titik terakhir pada atau sebelum 11 Des 2026 17:33 UTC |
| Kapitalisasi pasar untuk imbal hasil | $143.59M | Grafik dan waktu yang sama. Kolom papan menampilkan $143.61M dari `/coins/markets` |
| Pendapatan pemegang, 90 hari terakhir | $2.21M | Jumlah `dailyHoldersRevenue` DefiLlama setelah 12 Sep 2026 17:33 UTC sampai saat build |
| Dibayar ke pemegang per tahun | $8.95M | $2.21M × 365/90 |
| Suplai beredar 90 hari lalu | 462.37M | Kapitalisasi ÷ harga pada 12 Sep 2026 |
| Suplai beredar sekarang | 753.84M | Kapitalisasi ÷ harga saat build |
| Perubahan bersih suplai | 291.47M (+63.04%) | Sekarang dikurangi 90 hari lalu |
| Perubahan bersih, dalam dolar, per tahun | $225.16M | 291.47M × $0.1905 × 365/90 |
| Porsi bakar | 100% | Dari `lib/universe.mjs` |
| Dibakar per tahun, ditambahkan kembali | $8.95M | 100% × $8.95M |
| Suplai baru per tahun (dilusi) | $234.11M | max(0, $225.16M + $8.95M) |
| Bersih untuk pemegang per tahun | −$225.16M | $8.95M − $234.11M |
| Hasil di permukaan | 6.23% | $8.95M ÷ $143.59M |
| Hasil bersih | **−156.81%** | −$225.16M ÷ $143.59M |
| P/E permukaan → Ballast | 16.0× → – | P/E Ballast kosong karena tidak ada sisa setelah suplai baru |
| Porsi pembayaran yang termakan | 2615.2% | Suplai baru ÷ dibayar ke pemegang |
| Penilaian | **Murah tapi jebakan** | hasil bersih −156.81% nol atau lebih rendah, sementara hasil di permukaan 6.23% mencapai 1% atau lebih |

- Geodnet membeli kembali GEOD lalu mengirimnya ke alamat bakar, jadi seluruh pendapatan pemegang dihitung sebagai dibakar.
- Kenaikan suplai beredar terbesar dalam satu hari di jendela ini: **61.13% pada 2026-10-30**. Lonjakan sebesar ini biasanya pelepasan vesting dan kadang perubahan cara CoinGecko mengelompokkan suplai; lembar detail menampilkan peringatan.
- Masih terkunci: FDV $176.00M lebih tinggi 22.6% dari kapitalisasi $143.61M (suplai maks 1.000B, total 923.87M, beredar 753.84M).
- Onchain (Solana mainnet, slot 480287482): mint `7JA5eZdCzztSfQbJvS8aVVxMFfd81Rs9VvwnocV1mKHu`, program SPL Token, otoritas mint **aktif** (token baru masih bisa dicetak), otoritas freeze tidak ada, suplai onchain 302.25M, −67.28% dibanding total suplai CoinGecko. Mint di Solana memegang lebih sedikit dari total CoinGecko; sisanya biasanya ada di chain lain atau belum dijembatani.
- Dua belas bulan: 13 titik bulanan dengan jendela 90 hari penuh, dari 2025-12-16 sampai 2026-12-11. Hasil bersih bergerak dari −160.5% (2026-11-11) sampai +16.4% (2026-02-14) dan positif pada 2 dari 13 titik. Pembayaran ke pemegang per tahun bergerak dari $5.16M ke $8.95M; suplai baru per tahun dari $69.37M ke $236.27M.

<details><summary>GEOD: semua titik bulanan (data di balik grafik lembar detail)</summary>

| Titik (00:00 UTC) | Harga | Kapitalisasi | Dibayar / thn | Suplai baru / thn | Permukaan | Bersih |
|---|---:|---:|---:|---:|---:|---:|
| 2025-12-16 | $0.1302 | $57.13M | $5.16M | $69.37M | 9.0% | −112.4% |
| 2026-01-15 | $0.1547 | $49.06M | $6.14M | $6.15M | 12.5% | 0.0% |
| 2026-02-14 | $0.1237 | $39.24M | $6.45M | $0 | 16.4% | +16.4% |
| 2026-03-16 | $0.1341 | $56.41M | $6.83M | $0 | 12.1% | +12.1% |
| 2026-04-15 | $0.1417 | $60.71M | $6.96M | $70.91M | 11.5% | −105.3% |
| 2026-05-15 | $0.1412 | $62.57M | $7.66M | $79.77M | 12.2% | −115.3% |
| 2026-06-14 | $0.2170 | $97.19M | $8.16M | $32.03M | 8.4% | −24.6% |
| 2026-07-14 | $0.2019 | $91.22M | $8.50M | $27.67M | 9.3% | −21.0% |
| 2026-08-13 | $0.1900 | $86.64M | $8.56M | $18.43M | 9.9% | −11.4% |
| 2026-09-12 | $0.2164 | $100.07M | $8.71M | $21.46M | 8.7% | −12.7% |
| 2026-10-12 | $0.2844 | $131.48M | $8.85M | $20.97M | 6.7% | −9.2% |
| 2026-11-11 | $0.2257 | $170.29M | $8.97M | $282.36M | 5.3% | −160.5% |
| 2026-12-11 | $0.1923 | $144.95M | $8.95M | $236.27M | 6.2% | −156.8% |

</details>

---

## 9. Papan lengkap, 11 Desember 2026

Empat tabel ini adalah snapshot yang dicap secara lengkap. Tabel dibuat dari `public/data/snapshot.json` (SHA-256 `08ceabc6…249dcf70`), file yang sama yang hash-nya tersimpan di Solana devnet, jadi setiap angka bisa dicocokkan dengan memonya.

**Total untuk 16 token:** dibayar ke pemegang **$402.7M** setahun; suplai baru **$1,213.1M** setahun; 4 token berbobot, 1 muatan ringan, 5 murah tapi jebakan, dan 6 terombang-ambing; 10 dari 16 punya hasil bersih negatif.

### 9.1 Peringkat

| # | Token | Penilaian | Kapitalisasi pasar | Dibayar ke pemegang / thn | Suplai baru / thn | Hasil di permukaan | Hasil bersih | P/E permukaan → Ballast | Porsi termakan |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | **RAY** Raydium | Berbobot | $308.47M | $23.40M | $1.04M | 7.58% | +7.24% | 13.2× → 13.8× | 4.5% |
| 2 | **JUP** Jupiter | Berbobot | $630.19M | $34.25M | tidak ada | 5.42% | +5.42% | 18.5× → 18.5× | 0.0% |
| 3 | **ORCA** Orca | Berbobot | $61.21M | $2.94M | tidak ada | 4.78% | +4.78% | 20.9× → 20.9× | 0.0% |
| 4 | **MPLX** Metaplex | Berbobot | $19.47M | $871.5K | $20.6K | 4.48% | +4.38% | 22.3× → 22.8× | 2.4% |
| 5 | **PYTH** Pyth Network | Muatan ringan | $326.35M | $7.74M | $867.1K | 2.37% | +2.10% | 42.2× → 47.5× | 11.2% |
| 6 | **CLOUD** Sanctum | Terombang-ambing | $24.39M | tidak ada | tidak ada | 0.00% | 0.00% | – → – | – |
| 7 | **PRCL** Parcl | Terombang-ambing | $3.67M | tidak ada | $140.1K | 0.00% | −3.81% | – → – | – |
| 8 | **MET** Meteora | Murah tapi jebakan | $95.48M | $6.24M | $14.45M | 6.53% | −8.60% | 15.3× → – | 231.7% |
| 9 | **DRIFT** Drift | Terombang-ambing | $5.26M | tidak ada | $537.9K | 0.00% | −10.21% | – → – | – |
| 10 | **ORE** ORE | Murah tapi jebakan | $38.17M | $39.80M | $47.12M | 104.24% | −19.17% | 1.0× → – | 118.4% |
| 11 | **JTO** Jito | Terombang-ambing | $86.65M | $711.8K | $20.65M | 0.82% | −22.98% | 121.9× → – | 2900.9% |
| 12 | **RENDER** Render | Terombang-ambing | $587.68M | $5.61M | $168.24M | 0.95% | −27.64% | 104.8× → – | 2997.8% |
| 13 | **DBR** deBridge | Murah tapi jebakan | $86.22M | $4.66M | $32.35M | 5.41% | −32.11% | 18.5× → – | 693.9% |
| 14 | **KMNO** Kamino | Terombang-ambing | $114.57M | tidak ada | $51.10M | 0.00% | −44.57% | – → – | – |
| 15 | **PUMP** Pump.fun | Murah tapi jebakan | $809.62M | $267.54M | $642.45M | 33.03% | −46.29% | 3.0× → – | 240.1% |
| 16 | **GEOD** Geodnet | Murah tapi jebakan | $143.61M | $8.95M | $234.11M | 6.23% | −156.81% | 16.0× → – | 2615.2% |

### 9.2 Fakta suplai dan onchain

| Token | Beredar 90 hari lalu | Beredar sekarang | Perubahan | Porsi bakar | Dibakar / thn | Lonjakan 1 hari terbesar | Terkunci (FDV ÷ mcap − 1) | Suplai onchain | Selisih vs total CoinGecko | Otoritas mint | Program token |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **RAY** | 269.74M | 269.96M | +0.08% | 0% | – | 0.05% (2026-09-29) | 105.6% | 555.00M | 0.00% | dicabut | SPL Token |
| **JUP** | 3.319B | 3.319B | 0.00% | 0% | – | 0.00% (2026-09-27) | 106.7% | 6.861B | 0.00% | dicabut | SPL Token |
| **ORCA** | 60.80M | 60.79M | −0.02% | 0% | – | 0.00% (2026-11-29) | 23.4% | 75.00M | 0.00% | aktif | SPL Token |
| **MPLX** | 470.50M | 470.62M | +0.03% | 0% | – | 0.46% (2026-10-20) | 112.5% | 999.98M | 0.00% | aktif | SPL Token |
| **PYTH** | 7.875B | 7.880B | +0.07% | 0% | – | 0.07% (2026-12-11) | 27.0% | 10.000B | 0.00% | dicabut | SPL Token |
| **CLOUD** | 609.57M | 488.14M | −19.92% | 0% | – | 17.58% (2026-10-12) | 49.5% | 729.96M | 0.00% | dicabut | SPL Token |
| **PRCL** | 904.70M | 913.27M | +0.95% | 0% | – | 0.32% (2026-10-17) | 9.5% | 999.99M | 0.00% | aktif | SPL Token |
| **MET** | 550.90M | 572.25M | +3.87% | 0% | – | 0.87% (2026-09-26) | 74.3% | 997.72M | 0.00% | dicabut | SPL Token |
| **DRIFT** | 715.23M | 733.70M | +2.58% | 0% | – | 2.35% (2026-10-20) | 36.2% | 1000.00M | 0.00% | dicabut | SPL Token |
| **ORE** | 490.5K | 529.2K | +7.87% | 90% | $35.82M | 0.19% (2026-10-13) | 0.0% | 529.2K | +0.01% | aktif | SPL Token |
| **JTO** | 520.05M | 552.48M | +6.24% | 0% | – | 0.09% (2026-10-03) | 81.1% | 985.84M | −1.42% | dicabut | SPL Token |
| **RENDER** | 518.78M | 556.72M | +7.31% | 100% | $5.61M | 4.30% (2026-11-12) | 1.0% | 487.39M | −13.33% | aktif | SPL Token |
| **DBR** | 5.929B | 6.533B | +10.20% | 0% | – | 10.18% (2026-10-20) | 53.1% | 10.000B | 0.00% | dicabut | SPL Token |
| **KMNO** | 5.510B | 6.190B | +12.35% | 0% | – | 0.14% (2026-09-14) | 61.4% | 10.000B | 0.00% | dicabut | SPL Token |
| **PUMP** | 281.321B | 349.725B | +24.32% | 0% | – | 36.68% (2026-11-20) | 133.8% | 817.573B | 0.00% | dicabut | Token-2022 |
| **GEOD** | 462.37M | 753.84M | +63.04% | 100% | $8.95M | 61.13% (2026-10-30) | 22.6% | 302.25M | −67.28% | aktif | SPL Token |

"Lonjakan 1 hari terbesar" adalah kenaikan suplai beredar tersirat terbesar dari satu hari ke hari berikutnya di dalam jendela 90 hari. "Terkunci" menunjukkan seberapa besar nilai terdilusi penuh dibanding kapitalisasi pasar. "Selisih vs total CoinGecko" membandingkan suplai yang dipegang mint Solana dengan total suplai CoinGecko di semua chain. Mint Solana milik RENDER (−13.33%), GEOD (−67.28%), dan JTO (−1.42%) memegang lebih sedikit dari total CoinGecko, yang biasanya berarti sebagian suplai ada di chain lain atau belum dijembatani.

### 9.3 Fakta pasar dari CoinGecko

| Token | id CoinGecko | slug DefiLlama | Harga | Kapitalisasi | FDV | Beredar | Total suplai | Suplai maks | 30 hari | 1 tahun |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **RAY** | `raydium` | `raydium` | $1.1400 | $308.47M | $634.15M | 269.96M | 555.00M | 555.00M | −30.8% | +4.6% |
| **JUP** | `jupiter-exchange-solana` | `jupiter` | $0.1899 | $630.19M | 1.30B | 3.319B | 6.861B | 10.000B | −28.4% | −10.7% |
| **ORCA** | `orca` | `orca` | $1.0070 | $61.21M | $75.50M | 60.80M | 75.00M | 100.00M | −21.2% | −13.7% |
| **MPLX** | `metaplex` | `metaplex` | $0.04137 | $19.47M | $41.37M | 470.62M | 1.000B | 1.000B | −44.2% | −48.9% |
| **PYTH** | `pyth-network` | `pyth` | $0.04144 | $326.35M | $414.42M | 7.875B | 10.000B | 10.000B | −38.9% | −34.7% |
| **CLOUD** | `sanctum-2` | `sanctum` | $0.04996 | $24.39M | $36.47M | 488.16M | 729.96M | 1.000B | +11.1% | −45.1% |
| **PRCL** | `parcl` | `parcl` | $0.004020 | $3.67M | $4.02M | 913.27M | 999.99M | 1.000B | −30.0% | −84.1% |
| **MET** | `meteora` | `meteora` | $0.1668 | $95.48M | $166.38M | 572.54M | 997.72M | 1.000B | −44.5% | −37.7% |
| **DRIFT** | `drift-protocol` | `drift` | $0.007168 | $5.26M | $7.17M | 734.09M | 1.000B | 1.000B | −39.9% | −96.5% |
| **ORE** | `ore` | `ore-protocol` | $72.1300 | $38.17M | $38.17M | 529.2K | 529.2K | 3.00M | −29.4% | −16.1% |
| **JTO** | `jito-governance-token` | `jito` | $0.1569 | $86.65M | $156.89M | 552.30M | 1.000B | – | −54.2% | −60.9% |
| **RENDER** | `render-token` | `render-network-bme` | $1.0560 | $587.68M | $593.73M | 556.63M | 562.36M | 644.17M | −34.3% | −33.5% |
| **DBR** | `debridge` | `debridge` | $0.01320 | $86.22M | $131.99M | 6.532B | 10.000B | 10.000B | +3.5% | −41.8% |
| **KMNO** | `kamino` | `kamino` | $0.01849 | $114.57M | $184.93M | 6.195B | 10.000B | 10.000B | −43.4% | −70.4% |
| **PUMP** | `pump-fun` | `pump` | $0.002315 | $809.62M | 1.89B | 349.725B | 817.585B | 1000.000B | −36.1% | −16.6% |
| **GEOD** | `geodnet` | `geodnet` | $0.1905 | $143.61M | $176.00M | 753.84M | 923.87M | 1.000B | −17.2% | +28.5% |

### 9.4 Alamat mint

| Token | Mint di Solana mainnet | Dibaca pada slot | Otoritas freeze |
|---|---|---|---|
| **RAY** | `4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R` | 480287435 | tidak ada |
| **JUP** | `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` | 480287423 | tidak ada |
| **ORCA** | `orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE` | 480287465 | tidak ada |
| **MPLX** | `METAewgxyPbgwsseH8T16a39CQ5VyVxZi9zXiDPY18m` | 480287498 | tidak ada |
| **PYTH** | `HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3` | 480287443 | tidak ada |
| **CLOUD** | `CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu` | 480287523 | tidak ada |
| **PRCL** | `4LLbsb5ReP3yEtYzmXewyGjcir5uXtKFURtaEUVC2AHs` | 480287535 | tidak ada |
| **MET** | `METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL` | 480287461 | tidak ada |
| **DRIFT** | `DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7` | 480287509 | tidak ada |
| **ORE** | `oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp` | 480287431 | tidak ada |
| **JTO** | `jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL` | 480287475 | tidak ada |
| **RENDER** | `rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof` | 480287452 | ada |
| **DBR** | `DBRiDgJAMsM95moTzJs7M9LnkGErpbv9v6CUR1DXnUu5` | 480287489 | tidak ada |
| **KMNO** | `KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS` | 480287503 | tidak ada |
| **PUMP** | `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn` | 480287418 | tidak ada |
| **GEOD** | `7JA5eZdCzztSfQbJvS8aVVxMFfd81Rs9VvwnocV1mKHu` | 480287482 | tidak ada |

Alamat mint diambil dari detail koin CoinGecko (`detail_platforms.solana.contract_address`) lalu dibaca di Solana mainnet pada slot yang tertera. PUMP adalah mint Token-2022; lima belas lainnya memakai program SPL Token yang asli.

### 9.5 Papan langsung

Halaman menampilkan snapshot yang dicap lebih dulu, lalu menggantinya dengan angka langsung dari `/api/snapshot` ketika route itu menjawab. Pada 12 Desember 2026 pukul 10:04 UTC, papan langsung punya urutan yang sama dari atas ke bawah, dengan pergeseran kecil: RAY +7.11%, JUP +5.31%, ORCA +4.70%, MPLX +4.27%, PYTH +2.38%, CLOUD 0.00%, PRCL −3.78%, MET −8.66%, DRIFT −10.42%, ORE −19.06%, JTO −22.56%, RENDER −27.58%, DBR −32.15%, KMNO −44.39%, PUMP −44.64%, GEOD −156.77%. Cap membuktikan apa yang diterbitkan pada 17:33 UTC tanggal 11 Desember; papan langsung menunjukkan keadaan hari ini.

---

## 10. Cara API CoinGecko dipakai

CoinGecko adalah sumber data inti Ballast. Setiap kapitalisasi pasar, harga, angka suplai, titik riwayat, dan alamat mint di papan berasal dari CoinGecko Pro API (`https://pro-api.coingecko.com/api/v3`), dan endpoint onchain CoinGecko-lah yang membuat pengunjung bisa mengecek token Solana apa pun lewat alamat mint-nya.

### 10.1 Endpoint

| Endpoint | Dipanggil oleh | Parameter | Field yang dibaca Ballast |
|---|---|---|---|
| `GET /coins/markets` | `scripts/build-data.mjs` (sekali untuk ke-16 token), `/api/snapshot` (sekali per penyegaran), `/api/check` (sekali per token yang dicek) | `vs_currency=usd`, `ids=<16 id>`, `per_page=250`, `price_change_percentage=24h,30d,1y` | `id`, `name`, `symbol`, `image`, `current_price`, `market_cap`, `fully_diluted_valuation`, `circulating_supply`, `total_supply`, `max_supply`, `price_change_percentage_30d_in_currency`, `price_change_percentage_1y_in_currency` |
| `GET /coins/{id}/market_chart` | build (16 panggilan, `days=730`), `/api/snapshot` (16 panggilan, `days=500`), `/api/check` (1 panggilan, `days=200`) | `vs_currency=usd`, `interval=daily` | `prices`, `market_caps` |
| `GET /coins/{id}` | hanya build (16 panggilan) | `localization=false`, `tickers=false`, `market_data=false`, `community_data=false`, `developer_data=false`, `sparkline=false` | `detail_platforms.solana.contract_address` (mint), `platforms.solana` (cadangan), `categories`, `links.homepage[0]` |
| `GET /onchain/networks/solana/tokens/{mint}` | `/api/check` (1 panggilan per token yang dicek) | tidak ada | `data.attributes.coingecko_coin_id`, `name`, `symbol`, `image_url` |

### 10.2 Data CoinGecko di balik setiap bagian halaman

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

### 10.3 Anggaran panggilan

| Pekerjaan | Panggilan CoinGecko | Seberapa sering |
|---|---:|---|
| `npm run data` (build ulang penuh) | **33**: 1 markets + 16 grafik + 16 detail koin (skrip mencetak jumlahnya) | Manual, sebelum setiap pengecapan |
| `/api/snapshot` | 17: 1 markets + 16 grafik | Paling sering sekali per jam per cache edge (`s-maxage=3600`); di antara penyegaran, jawaban dari cache yang disajikan, dan sampai satu hari jawaban lama disajikan sambil jawaban baru diambil (`stale-while-revalidate=86400`) |
| `/api/check` | 3: 1 pencarian onchain + 1 markets + 1 grafik (1 kalau mint tidak terdaftar) | Sekali per mint per 15 menit (`s-maxage=900`; 10 menit untuk "tidak terdaftar") |
| `/api/wallet` | 0 (harga diambil dari papan yang sudah dimuat) | – |

### 10.4 Autentikasi dan penanganan key

- Key dibaca dari variabel lingkungan `COINGECKO_API_KEY` di server (pengaturan proyek Vercel di produksi, `.env` di komputer lokal). `.env` tercantum di `.gitignore`; `.env.example` hanya berisi nama-nama kosong.
- Permintaan mengirim key di header `x-cg-pro-api-key`, tidak pernah di URL. Sebagai pengaman kedua, pesan galat membuang parameter `x_cg_pro_api_key=` sebelum dilempar.
- Hanya kode server yang memanggil CoinGecko (`lib/sources.mjs`, `api/check.js`). Bundel browser tidak berisi key dan tidak pernah memanggil CoinGecko langsung.
- Tanpa key, `cgClient()` melempar "COINGECKO_API_KEY missing"; halaman lalu tetap menampilkan snapshot yang dicap.

### 10.5 Galat dan percobaan ulang

`getJSON()` di `lib/sources.mjs` mencoba paling banyak empat kali. Ketika CoinGecko menjawab 429 (batas permintaan) atau galat 5xx, atau ketika jaringan gagal, fungsi ini menunggu 600 ms × n² sebelum percobaan ke-n + 1 (0.6 detik, 2.4 detik, 5.4 detik). Jawaban 4xx lain (misalnya 404 untuk koin yang tidak dikenal) langsung berhenti, karena bertanya lagi tidak akan membantu. `tests/sources.test.mjs` menguji kedua perilaku itu dengan `fetch` tiruan. Route API mengubah kegagalan terakhir menjadi HTTP 502 berisi teks galatnya; halaman memperlakukannya sebagai "tetap pakai snapshot tersimpan".

### 10.6 Atribusi

Footer setiap halaman berbunyi "Data pasar oleh CoinGecko" di samping logo CoinGecko (`public/coingecko.png`) dan bertaut ke https://www.coingecko.com/en/api. Lembar detail setiap token bertaut ke halaman CoinGecko token itu. README ini mencantumkan CoinGecko di bab 10 dan 31.

### 10.7 Mengapa CoinGecko cocok untuk pekerjaan ini

- **Satu deret yang konsisten.** Harga dan kapitalisasi pasar untuk setiap hari dalam dua tahun terakhir dari satu sumber, sehingga suplai beredar (kapitalisasi ÷ harga) konsisten dari hari pertama uji balik sampai hari ini.
- **Field suplai dalam satu panggilan.** Suplai beredar, total, dan maksimum ditambah FDV untuk ke-16 token dalam satu permintaan `/coins/markets`.
- **Alamat mint Solana.** Detail koin memetakan setiap koin ke mint Solana-nya, yang lalu dibaca Ballast di onchain.
- **Pencarian onchain.** `/onchain/networks/solana/tokens/{mint}` mengubah mint apa pun yang ditempel pengunjung menjadi koin CoinGecko, dan itulah yang membuat cek token bekerja di luar 16 token papan.

---

## 11. Cara Solana dipakai

Ballast memakai Solana dengan tiga cara: membaca akun mint di mainnet, membaca saldo wallet di mainnet, dan mencap setiap set data yang diterbitkan di devnet supaya angkanya bisa diverifikasi kemudian. Ballast tidak pernah meminta pengunjung menandatangani apa pun.

### 11.1 Akun mint (mainnet)

Saat build dan pada setiap cek token, `solanaMint()` di `lib/sources.mjs` mengirim `getAccountInfo` dengan `encoding: "jsonParsed"` dan `commitment: "confirmed"` ke RPC mainnet (`SOLANA_RPC_URL`, bawaan `https://api.mainnet-beta.solana.com`). Dari mint yang sudah diurai, yang disimpan:

| Field | Dipakai untuk |
|---|---|
| `supply` dan `decimals` | Suplai onchain, dibandingkan dengan total suplai CoinGecko |
| `mintAuthority` | "Aktif" (token baru masih bisa dicetak) atau "dicabut" (suplai terkunci di onchain) |
| `freezeAuthority` | Ditampilkan di tabel mint (hanya RENDER yang punya) |
| `owner` akun | Program token pemilik mint itu (SPL Token atau Token-2022) |
| `context.slot` | Slot saat pembacaan terjadi, diterbitkan bersama data |

### 11.2 Saldo wallet (mainnet)

`/api/wallet?owner=<alamat>` memanggil `getTokenAccountsByOwner` dua kali, sekali untuk setiap program token:

| Program | Id |
|---|---|
| SPL Token | `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA` |
| Token-2022 | `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb` |

Kedua panggilan diperlukan: PUMP adalah mint Token-2022, jadi pembaca wallet yang hanya bertanya ke program asli akan melewatkannya. Route ini menyimpan akun token yang mint-nya ada di papan, menjumlahkan beberapa akun dengan mint yang sama, membuang saldo nol, dan mengembalikan `{ sym, mint, amount }` untuk masing-masing. Halaman lalu mengalikannya dengan harga terkini dan menggabungkan hasil bersihnya. Sebuah tes (`tests/wallet.test.mjs`) memastikan kedua id program adalah kunci publik 32 byte yang valid dan sama dengan id resminya.

### 11.3 Sambungan wallet

- Halaman memakai Solana wallet adapter resmi (`@solana/wallet-adapter-react`) dengan adapter Phantom, Solflare, Coinbase Wallet, Trust, dan Ledger, ditambah setiap wallet yang mendaftarkan diri lewat Wallet Standard.
- Penyedia koneksi diarahkan ke mainnet (`https://api.mainnet-beta.solana.com`) karena saldo ada di sana.
- Ballast hanya membaca kunci publik. Kode tidak memanggil metode tanda tangan apa pun (`signMessage`, `signTransaction`, `sendTransaction`), jadi wallet yang tersambung tidak pernah diminta menyetujui apa pun selain sambungan itu sendiri.
- `autoConnect` menyambungkan kembali wallet yang pernah disambungkan pengunjung. "Putuskan" di menu alamat mengakhirinya.

### 11.4 Cap di devnet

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

![Transaksi cap di Solana Explorer (devnet)](docs/screenshots/devnet-stamp.png)

### 11.5 Memverifikasi cap sendiri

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

### 11.6 Mengapa cap di devnet

Sebuah cap hanya perlu bersifat publik, berurutan menurut waktu, dan tidak bisa diubah setelahnya. Devnet memberi ketiganya tanpa menghabiskan uang sungguhan, dan siapa pun bisa membacanya lewat RPC publik. Dalam kasus yang jarang, devnet bisa di-reset; karena itu rincian cap juga disimpan di `public/data/attest.json` dan di riwayat repositori ini, dan hash-nya selalu bisa dihitung ulang dari filenya.

---

## 12. Cara DefiLlama dipakai

DefiLlama memasok satu angka yang tidak diterbitkan CoinGecko: berapa uang yang dikirim protokol ke pemegang tokennya.

| Panggilan | Di mana | Yang dibaca Ballast |
|---|---|---|
| `GET https://api.llama.fi/summary/fees/{slug}?dataType=dailyHoldersRevenue` | build, `/api/snapshot`, `/api/check` | `totalDataChart`: `[unixSeconds, usd]` per hari, diubah menjadi `[ms, usd]` |
| `GET https://api.llama.fi/overview/fees/solana?dataType=dailyHoldersRevenue&excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true` | hanya build | Setiap protokol Solana yang punya pendapatan pemegang dalam setahun terakhir |
| `GET https://api.llama.fi/summary/fees/{slug}?dataType=dailyHoldersRevenue&excludeTotalDataChart=true` | hanya build | `gecko_id` setiap protokol itu |

**Pendapatan pemegang** (holder revenue) adalah nama dari DefiLlama untuk bagian pendapatan protokol yang sampai ke pemegang token: buyback, burn, dan pembagian ke staker. Ballast memakainya apa adanya; metodologi setiap protokol tercantum di halaman protokol tersebut di DefiLlama.

**Peta slug.** Build mengubah ringkasan itu menjadi `public/data/llama-map.json`: id koin CoinGecko → slug DefiLlama, untuk setiap protokol Solana yang membayar pemegang dalam setahun terakhir ditambah ke-16 token papan (55 entri di file saat ini). Ketika pengunjung mengecek sebuah mint, `/api/check` menemukan id koinnya lewat CoinGecko lalu slug-nya lewat peta ini. Token yang protokolnya tidak ada di peta dianggap tidak membayar pemegang sama sekali, dan kartu hasil menyebutkannya.

Tidak perlu key. Panggilan pendapatan per protokol memakai aturan percobaan ulang yang sama dengan panggilan CoinGecko (bab 10.5); dua panggilan peta yang hanya ada di build dijalankan sekali dan melewati protokol yang gagal.

---

## 13. Arsitektur

### 13.1 Komponen

```mermaid
flowchart LR
  subgraph Browser
    UI["Aplikasi React: papan, hero, wallet, cek token, uji balik, verifikasi"]
    W["Ekstensi wallet: Phantom, Solflare, Coinbase, Trust, Ledger"]
  end
  subgraph Vercel
    S["File statis: index.html, data/*.json, i18n/*.json"]
    A1["api/snapshot"]
    A2["api/check"]
    A3["api/wallet"]
    A4["api/locale"]
  end
  CG[("CoinGecko Pro API")]
  DL[("DefiLlama API")]
  SM[("RPC Solana mainnet")]
  SD[("RPC Solana devnet")]
  UI --> S
  UI --> A1 & A2 & A3 & A4
  UI -- "getTransaction (Verifikasi sekarang)" --> SD
  W -- "hanya kunci publik" --> UI
  A1 --> CG & DL
  A2 --> CG & DL & SM
  A3 --> SM
```

```mermaid
flowchart LR
  B["npm run data (scripts/build-data.mjs)"] -- "snapshot.json, backtest.json, llama-map.json" --> P["public/data"]
  P --> T["npm run attest (scripts/attest.mjs)"]
  T -- "transaksi Memo" --> SD[("Solana devnet")]
  T -- "attest.json" --> P
  L["npm run i18n (scripts/translate.mjs)"] -- "247 file" --> I["public/i18n"]
```

### 13.2 Yang terjadi saat halaman dimuat

1. Browser memuat `index.html`. Skrip kecil di dalamnya menerapkan tema tersimpan sebelum apa pun digambar, jadi tidak ada kilatan tema yang salah.
2. Aplikasi memilih bahasa awal (bab 17) dan, kalau bukan Inggris atau Indonesia, mengambil `/i18n/<kode>.json`.
3. Bersamaan dengan itu, aplikasi mengambil `/data/snapshot.json`, `/data/backtest.json`, dan `/data/attest.json` (statis, cepat) serta `/api/snapshot` (langsung, lebih lambat).
4. Snapshot tersimpan mengisi halaman begitu tiba. Ketika jawaban langsung tiba dengan baris data, jawaban itu menggantikan snapshot dan catatan sumber papan berubah menjadi "Langsung dari CoinGecko". Kalau route langsung gagal, pengunjung tidak melihat perubahan apa pun.
5. Kalau belum ada bahasa yang dipilih, aplikasi bertanya negara pengunjung ke `/api/locale` dan berganti bahasa sekali kalau negara itu memerlukannya.
6. Wallet adapter menyambungkan kembali wallet yang pernah tersambung, dan bagian wallet membaca saldonya.

### 13.3 Susunan kode

| Lapisan | File | Aturan |
|---|---|---|
| Hitungan | `lib/engine.mjs` | Fungsi murni, tanpa jaringan, tanpa membaca tanggal dari jam. Diuji langsung |
| Penyusunan baris | `lib/compute.mjs` | Menggabungkan data pasar, grafik, pendapatan, dan fakta onchain menjadi satu baris papan; dipakai bersama oleh build dan route langsung |
| Sumber data | `lib/sources.mjs` | Satu-satunya tempat yang berbicara dengan CoinGecko (papan), DefiLlama, dan akun mint Solana |
| Daftar token | `lib/universe.mjs` | 16 token: simbol, nama, slug DefiLlama, id CoinGecko, porsi bakar |
| Route server | `api/*.js` | Pembungkus tipis: membaca query, memanggil `lib/`, menjawab JSON dengan header cache |
| Front end | `src/*.tsx` | Komponen React 19; tidak ada hitungan data selain format angka dan penggabungan wallet |
| Skrip | `scripts/*.mjs` | Build data, cap devnet, terjemahan mesin |

Server pengembangan lokal memasang file `api/*.js` yang sama lewat plugin Vite kecil (`vite.config.ts`), jadi `npm run dev` berperilaku seperti produksi.

---

## 14. Referensi API

Semua route menjawab JSON (`content-type: application/json; charset=utf-8`) dan menerima `GET`. URL dasar di produksi: `https://ballast-yield.vercel.app`. Alamat dicek terhadap base58 dengan panjang 32 sampai 44 karakter sebelum ada panggilan jaringan.

### 14.1 `GET /api/snapshot`

Papan langsung: data pasar dan grafik CoinGecko serta pendapatan DefiLlama yang baru, dihitung ulang dengan mesin yang sama. Alamat mint, cek onchain, kategori, dan homepage disalin dari snapshot yang dicap (jarang berubah dan butuh panggilan tambahan).

| | |
|---|---|
| Parameter | tidak ada |
| Cache | `public, s-maxage=3600, stale-while-revalidate=86400` |
| 200 | `{ generatedAt, windowDays: 90, live: true, rows: Row[] }`, baris diurutkan menurut hasil bersih, terbaik lebih dulu |
| 502 | `{ error: "<pesan>" }` kalau CoinGecko atau DefiLlama gagal setelah dicoba ulang |

Jawaban nyata (12 Desember 2026; baris pertama dipendekkan, field yang dihilangkan ditandai "..."):

```json
{
  "generatedAt": "2026-12-12T10:04:22.452Z",
  "windowDays": 90,
  "live": true,
  "rows": [
    { "sym": "RAY", "name": "Raydium", "verdict": "ballast",
      "metrics": { "price": 1.1282739285752377, "mcap": 304656280.7746721,
                   "holderRevenue": 22952931.72222222, "dilution": 1286034.7246084353, "net": 21666896.997613784,
                   "headlineYield": 0.07534041859848778, "netYield": 0.07111915415798999, "...": "..." },
      "...": "..." }
  ]
}
```

### 14.2 `GET /api/check?mint=<alamat>`

Token Solana apa pun: pencarian onchain CoinGecko, lalu data pasar dan riwayat 200 hari, lalu pendapatan pemegang DefiLlama lewat peta slug, lalu hitungan yang sama. Mint juga dibaca di Solana mainnet.

| | |
|---|---|
| `mint` | Alamat mint base58 (wajib) |
| Cache | `public, s-maxage=900` untuk hasil; `public, s-maxage=600` untuk "tidak ditemukan" |
| 200, ditemukan | `{ found: true, name, symbol, image, cg, llama, burn, mcap, metrics, verdict, onchain: { mintAuthority, supply } }` |
| 200, tidak terdaftar | `{ found: false, onchain }`, atau `{ found: false, name, symbol, onchain }` kalau CoinGecko mengenal tokennya tetapi belum punya halaman koin untuknya |
| 400 | `{ error: "invalid mint" }` |
| 502 | `{ error: "<pesan>" }` |

Jawaban nyata untuk Jupiter (`JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`, 12 Desember 2026):

```json
{
  "found": true, "name": "Jupiter", "symbol": "JUP", "cg": "jupiter-exchange-solana", "llama": "jupiter", "burn": 0,
  "mcap": 639271560,
  "metrics": {
    "price": 0.192655288018447, "mcap": 639249287.732415,
    "supplyNow": 3318098840.2000465, "supplyThen": 3319369204.37, "supplyGrowth": -0.00038271252510291287,
    "holderRevenue": 33984655.222222224, "burned": 0, "dilution": 0, "net": 33984655.222222224,
    "headlineYield": 0.053163383791595166, "netYield": 0.053163383791595166,
    "headlinePE": 18.809938884253157, "ballastPE": 18.809938884253157
  },
  "verdict": "ballast",
  "onchain": { "mintAuthority": null, "supply": 6861485326.506476 }
}
```

Dua jawaban nyata lain pada hari yang sama: Wormhole (`85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ`) menghasilkan `verdict: "adrift"`, hasil bersih −28.3%, tanpa slug DefiLlama; Wrapped SOL (`So11111111111111111111111111111111111111112`) menghasilkan `verdict: "adrift"` dengan hasil bersih −41.3%. Wrapped SOL mengingatkan untuk apa metrik ini dibuat: tidak ada protokol yang membayar pemegang SOL dari pendapatannya, dan angka beredar CoinGecko untuk token yang dibungkus itu berubah ketika SOL dibungkus dan dibuka kembali. Metrik ini dibuat untuk token protokol yang membayar pemegangnya.

### 14.3 `GET /api/wallet?owner=<alamat>`

| | |
|---|---|
| `owner` | Alamat wallet base58 (wajib) |
| Cache | `public, s-maxage=60` |
| 200 | `{ owner, holdings: [{ sym, mint, amount }] }`, token yang dipantau dengan saldo di atas nol |
| 400 | `{ error: "invalid owner" }` |
| 502 | `{ error: "<pesan>" }`, misalnya ketika RPC publik membatasi permintaan |

Jawaban nyata untuk alamat publik `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` (12 Desember 2026, jumlah dibulatkan di sini):

```json
{
  "owner": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  "holdings": [
    { "sym": "JTO", "mint": "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", "amount": 17000013.9 },
    { "sym": "KMNO", "mint": "KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS", "amount": 70000000 },
    { "sym": "MET", "mint": "METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL", "amount": 10000000 },
    { "sym": "RENDER", "mint": "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof", "amount": 26440679.868 },
    { "sym": "ORCA", "mint": "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE", "amount": 500000 },
    { "sym": "PYTH", "mint": "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", "amount": 240000000 },
    { "sym": "JUP", "mint": "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", "amount": 60000000 },
    { "sym": "RAY", "mint": "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", "amount": 16000000 },
    { "sym": "PUMP", "mint": "pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn", "amount": 13000000000 }
  ]
}
```

Hasil olahan halaman, pada harga snapshot:

| Token | Jumlah | Nilai pada harga snapshot | Bobot | Hasil bersih | Kontribusi | Penilaian |
|---|---:|---:|---:|---:|---:|---:|
| **PUMP** | 13.000B | $30.10M | 29.0% | −46.29% | −13.43% | Murah tapi jebakan |
| **RENDER** | 26.44M | $27.92M | 26.9% | −27.64% | −7.44% | Terombang-ambing |
| **RAY** | 16.00M | $18.24M | 17.6% | +7.24% | +1.27% | Berbobot |
| **JUP** | 60.00M | $11.39M | 11.0% | +5.42% | +0.59% | Berbobot |
| **PYTH** | 240.00M | $9.95M | 9.6% | +2.10% | +0.20% | Muatan ringan |
| **JTO** | 17.00M | $2.67M | 2.6% | −22.98% | −0.59% | Terombang-ambing |
| **MET** | 10.00M | $1.67M | 1.6% | −8.60% | −0.14% | Murah tapi jebakan |
| **KMNO** | 70.00M | $1.29M | 1.2% | −44.57% | −0.56% | Terombang-ambing |
| **ORCA** | 500.0K | $503.5K | 0.5% | +4.78% | +0.02% | Berbobot |
| **Total** |  | **$103.73M** | 100% | **−20.06%** | **−20.06%** |  |

### 14.4 `GET /api/locale`

| | |
|---|---|
| Parameter | tidak ada |
| Cache | `private, no-store` |
| 200 | `{ country: "US" }`: kode dua huruf dari header `x-vercel-ip-country` milik Vercel, atau `{ country: null }` kalau header itu tidak ada (pengembangan lokal) |

Route ini tidak pernah membaca, menyimpan, atau mengembalikan alamat IP. Route ini hanya meneruskan kode negara yang sudah ditempelkan edge Vercel ke permintaan.

### 14.5 File statis

| Path | Isi |
|---|---|
| `/data/snapshot.json` | Papan yang dicap (bab 15.1) |
| `/data/backtest.json` | Uji balik yang dicap (bab 15.2) |
| `/data/attest.json` | Catatan cap devnet (bab 15.3) |
| `/data/llama-map.json` | Id CoinGecko → slug DefiLlama (bab 12) |
| `/i18n/<kode>.json` | Satu terjemahan mesin per bahasa (bab 17) |
| `/og.png` | Gambar pratinjau media sosial, 1200 × 630 |

---

## 15. File data dan skemanya

### 15.1 `public/data/snapshot.json`

Tingkat atas: `generatedAt` (waktu ISO), `windowDays` (90), `sources` (tiga teks berisi nama API), `rows` (16 baris, diurutkan menurut hasil bersih), `sha256` (hash dokumen tanpa field ini).

Satu baris:

| Field | Tipe | Arti |
|---|---|---|
| `sym`, `name` | string | Simbol dan nama tampilan |
| `cg`, `llama` | string | Id CoinGecko dan slug DefiLlama |
| `burn` | number | Porsi bakar, 0 sampai 1 |
| `image` | string | URL logo dari CoinGecko |
| `price`, `mcap`, `fdv` | number | Dari `/coins/markets` |
| `circulating`, `totalSupply`, `maxSupply` | number atau null | Dari `/coins/markets` |
| `change30d`, `change1y` | number | Perubahan harga dalam persen (satuan CoinGecko) |
| `overhang` | number | FDV ÷ kapitalisasi pasar − 1 |
| `metrics` | object atau null | Keluaran `metricsAt()`: `price`, `mcap`, `supplyNow`, `supplyThen`, `supplyGrowth`, `holderRevenue`, `burned`, `dilution`, `net`, `headlineYield`, `netYield`, `headlinePE`, `ballastPE` |
| `verdict` | string | `ballast`, `light`, `trap`, `adrift`, atau `unknown` |
| `eaten` | number atau null | Dilusi ÷ pendapatan pemegang |
| `supplyJump` | object | `{ jump, at }`: kenaikan satu hari terbesar di dalam jendela dan tanggalnya |
| `history` | array | Sampai 13 titik: `{ t, price, mcap, holderRevenue, dilution, netYield, headlineYield }` |
| `mint` | string atau null | Alamat mint Solana |
| `onchain` | object atau null | `{ supply, mintAuthority, freezeAuthority, program, slot, supplyGapVsCoinGecko }` |
| `categories` | string[] | Sampai empat kategori CoinGecko |
| `homepage` | string atau null | Tautan homepage pertama dari CoinGecko |

Ukuran: 58,972 byte. Semua field uang dalam USD; semua porsi berupa pecahan (0.0724 = 7.24%), kecuali `change30d` dan `change1y` yang memakai satuan persen CoinGecko.

### 15.2 `public/data/backtest.json`

| Kunci | Uji | Bentuk |
|---|---|---|
| `net` | Diurutkan menurut hasil bersih, sepertiga atas melawan sepertiga bawah, langkah 30 hari, tahan 30 hari | `{ key, stepDays, holdDays, periods: [{ date, n, top[], bottom[], topRet, bottomRet, allRet }], summary: { periods, meanSpread, tStat, hitRate, growthTop, growthBottom, growthAll } }` |
| `headline` | Sama, diurutkan menurut hasil di permukaan | Sama |
| `split90` | Hasil bersih positif melawan nol atau negatif, langkah 30 hari, tahan 90 hari (tumpang tindih) | `{ stepDays, holdDays, overlapping, periods: [{ date, pos[], neg[], posRet, negRet }], summary: { periods, posMean, negMean, meanDiff, tStat, hitRate } }` |
| `split90Clean` | Pembagian yang sama, langkah 90 hari, tahan 90 hari (tanpa tumpang tindih) | Sama |
| `split30` | Pembagian yang sama, langkah 30 hari, tahan 30 hari | Sama |

Ditambah `generatedAt`, sama dengan milik snapshot. Ukuran: 17,158 byte.

### 15.3 `public/data/attest.json`

`cluster`, `signature`, `slot`, `memo`, `snapshotSha256`, `backtestSha256`, `snapshotAt`, `signer`, `stampedAt`. Ditulis oleh `scripts/attest.mjs` setelah transaksinya terkonfirmasi.

### 15.4 `public/data/llama-map.json`

Objek datar: `{ "<id coingecko>": "<slug defillama>", ... }`, 55 entri.

### 15.5 `public/i18n/<kode>.json` dan `src/i18n/machine-list.json`

Setiap file terjemahan berbentuk `{ code, name, t }`, dengan `t` memetakan kunci bertitik dari kamus Inggris (misalnya `board.title` atau `hero.hook`) ke teks terjemahannya. Templat menyimpan lubang bernomor seperti `{0}`; terjemahan yang lubangnya tidak sama dengan versi Inggris kembali ke bahasa Inggris untuk teks itu. `machine-list.json` mendaftar 247 bahasa terjemahan mesin sebagai `{ code, name }`, diurutkan menurut nama Inggris.

---

## 16. Uji balik selengkapnya

### 16.1 Pertanyaan

Seandainya pembaca memakai hasil bersih untuk memilih token di masa lalu, apakah itu membantu? Uji balik tidak bisa membuktikannya, tetapi bisa menunjukkan apakah data membantahnya. Ballast menerbitkan uji ini beserta titik lemahnya, karena hasil kecil yang jujur lebih berguna daripada hasil besar yang rapuh.

### 16.2 Rancangan

- **Walk-forward.** Pada setiap tanggal mulai `t`, metrik setiap token dihitung hanya dengan data sampai `t` (`metricsAt(t, …)`), persis seperti yang akan ditampilkan papan langsung pada hari itu.
- **Awal.** Tanggal mulai pertama adalah yang paling akhir dari dua hari: hari ketika setidaknya enam token punya 91 hari riwayat pendapatan pemegang, dan 609 hari sebelum build (grafik mencapai 730 hari ke belakang, jadi setiap tanggal mulai punya jendela harga 90 hari penuh di belakangnya). Pada data yang dicap, itu 11 April 2025. Tanggal mulai lalu bergeser maju 30 hari (90 hari untuk pembagian bersih) selama periode tahannya berakhir sebelum build.
- **Imbal hasil ke depan.** Harga pada `t + hari tahan` ÷ harga pada `t` − 1, bobot sama di dalam setiap kelompok.
- **Uji sepertiga** (`net`, `headline`): urutkan menurut skor, ambil sepertiga atas dan sepertiga bawah (masing-masing `floor(n / 3)` token), catat selisihnya. Butuh setidaknya enam token dengan metrik.
- **Uji pembagian** (`split90`, `split90Clean`, `split30`): hasil bersih positif melawan hasil bersih nol atau negatif. Butuh setidaknya satu token di setiap kelompok.
- **Statistik.** Rata-rata selisih, statistik t = rata-rata ÷ (simpangan baku ÷ √periode), rasio menang = porsi periode dengan selisih positif, dan pertumbuhan $1 kalau imbal hasil setiap periode dimajemukkan.

### 16.3 Ringkasan

| Uji (kunci di backtest.json) | Periode | Rata-rata selisih | t-stat | Rasio menang | Pertumbuhan $1 atas / bawah / semua, atau rata-rata pos / neg |
|---|---:|---:|---:|---:|---:|
| `net` (30/30) | 20 | +0.22% | 0.05 | 65% | 0.712 / 0.834 / 0.635 |
| `headline` (30/30) | 20 | +2.77% | 0.69 | 55% | 0.945 / 0.458 / 0.635 |
| `split90` (30/90, overlapping) | 17 | +7.53% | 1.23 | 59% | +1.8% / −5.8% |
| `split90Clean` (90/90) | 5 | +3.39% | 0.28 | 40% | +7.9% / +4.5% |
| `split30` (30/30) | 19 | +2.65% | 0.76 | 58% | −0.8% / −3.4% |

### 16.4 Cara membacanya

- **Pembagian 90 hari adalah hasil utama, dan hasilnya lemah.** Token dengan hasil bersih positif bergerak rata-rata +1.8% selama 90 hari berikutnya; sisanya bergerak −5.8%. Selisih 7.5 poin itu positif pada 10 dari 17 tanggal mulai (59%). Dengan statistik t 1.23, kebetulan tidak bisa dikesampingkan, dan karena jendela 90 hari baru dimulai setiap 30 hari, periode yang bersebelahan berbagi dua pertiga harinya, sehingga statistik t tampak lebih kuat dari kenyataannya.
- **Versi bersihnya lebih lemah lagi.** Dengan jendela 90 hari yang tidak tumpang tindih, hanya tersisa 5 periode; selisihnya +3.4 poin dengan t = 0.28 dan rasio menang 40%.
- **Mengurutkan menurut hasil bersih tidak memisahkan pemenang dari pecundang.** Sepertiga atas melawan sepertiga bawah, 30 hari setiap kali, menunjukkan rata-rata selisih +0.22% dengan t = 0.05. Dimajemukkan selama 20 periode, $1 di sepertiga atas menjadi $0.712 dan $1 di sepertiga bawah menjadi $0.834; $1 yang disebar ke semua token menjadi $0.635.
- **Mengurutkan menurut hasil di permukaan tidak lebih baik.** Selisih +2.77%, t = 0.69.
- **Bias penyintas.** Ke-16 token dipilih pada Desember 2026 di antara token yang masih ada dan masih membayar pemegang atau berukuran besar. Token yang mati lebih awal tidak ada di sampel.
- **Yang didukungnya.** Hasil bersih adalah fakta pembukuan tentang 90 hari terakhir. Uji balik tidak menunjukkan keunggulan trading yang bisa diandalkan dari angka itu; uji balik juga tidak menunjukkan apa pun yang membantah gagasan bahwa dilusi penting bagi pemegang. Ballast menyajikannya sebagai ukuran, bukan sinyal.

### 16.5 Setiap periode: hasil bersih positif melawan sisanya, tahan 90 hari (`split90`)

| Mulai | Bersih positif: rata-rata | Nol atau negatif: rata-rata | Selisih | Kelompok positif | Kelompok nol/negatif |
|---|---:|---:|---:|---:|---:|
| 2025-05-11 | −9.2% | −15.2% | +6.0% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-06-10 | +6.2% | +10.1% | −3.9% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-07-10 | +4.5% | +29.2% | −24.8% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-08-09 | −55.3% | −21.7% | −33.6% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-09-08 | −58.8% | −32.7% | −26.1% | RAY, ORCA, MPLX | JUP, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | −58.2% | −43.5% | −14.7% | RAY, ORCA, MPLX | JUP, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-11-07 | −44.7% | −45.3% | +0.6% | PUMP, RAY, RENDER, ORCA, MPLX | JUP, PYTH, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-12-07 | −38.3% | −36.5% | −1.8% | PUMP, JUP, RAY, PYTH, ORCA, MPLX | RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | −33.3% | −51.5% | +18.3% | PUMP, JUP, RAY, PYTH, ORCA, GEOD, MPLX | RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-02-05 | +7.2% | −18.7% | +26.0% | PUMP, JUP, ORE, RAY, MET, ORCA, GEOD, MPLX | PYTH, RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-03-07 | +8.8% | −12.0% | +20.8% | PUMP, RAY, RENDER, ORCA, GEOD, MPLX | JUP, ORE, PYTH, MET, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | +24.0% | +29.2% | −5.2% | PUMP, RAY, PYTH, ORCA, MPLX | JUP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-05-06 | −8.4% | −11.0% | +2.6% | PUMP, RAY, PYTH, MPLX | JUP, ORE, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-06-05 | +61.7% | +16.9% | +44.8% | PUMP, JUP, RAY, MPLX | ORE, PYTH, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | +102.3% | +58.9% | +43.3% | PUMP, JUP, RAY, ORCA, MPLX | ORE, PYTH, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-08-04 | +96.3% | +48.3% | +48.0% | JUP, RAY, MET, ORCA, MPLX | PUMP, ORE, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-09-03 | +25.4% | −2.4% | +27.8% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |

### 16.6 Setiap periode: pembagian yang sama tanpa tumpang tindih (`split90Clean`)

| Mulai | Bersih positif: rata-rata | Nol atau negatif: rata-rata | Selisih | Kelompok positif | Kelompok nol/negatif |
|---|---:|---:|---:|---:|---:|
| 2025-07-10 | +4.5% | +29.2% | −24.8% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | −58.2% | −43.5% | −14.7% | RAY, ORCA, MPLX | JUP, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | −33.3% | −51.5% | +18.3% | PUMP, JUP, RAY, PYTH, ORCA, GEOD, MPLX | RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | +24.0% | +29.2% | −5.2% | PUMP, RAY, PYTH, ORCA, MPLX | JUP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | +102.3% | +58.9% | +43.3% | PUMP, JUP, RAY, ORCA, MPLX | ORE, PYTH, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |

### 16.7 Setiap periode: pembagian yang sama, tahan 30 hari (`split30`)

| Mulai | Bersih positif: rata-rata | Nol atau negatif: rata-rata | Selisih | Kelompok positif | Kelompok nol/negatif |
|---|---:|---:|---:|---:|---:|
| 2025-05-11 | −21.5% | −19.2% | −2.3% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-06-10 | −8.1% | +2.2% | −10.3% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-07-10 | +3.0% | +11.3% | −8.3% | RAY, GEOD | JUP, ORCA, JTO, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-08-09 | +11.9% | −0.2% | +12.1% | RAY | JUP, ORCA, JTO, GEOD, DBR, MPLX, KMNO, DRIFT, CLOUD, PRCL |
| 2025-09-08 | −8.1% | +17.6% | −25.6% | RAY, ORCA, MPLX | JUP, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | −42.4% | −32.3% | −10.1% | RAY, ORCA, MPLX | JUP, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-11-07 | −20.2% | −21.2% | +1.0% | PUMP, RAY, RENDER, ORCA, MPLX | JUP, PYTH, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2025-12-07 | −7.6% | +7.0% | −14.7% | PUMP, JUP, RAY, PYTH, ORCA, MPLX | RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | −26.6% | −36.2% | +9.6% | PUMP, JUP, RAY, PYTH, ORCA, GEOD, MPLX | RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-02-05 | −8.4% | −9.9% | +1.5% | PUMP, JUP, ORE, RAY, MET, ORCA, GEOD, MPLX | PYTH, RENDER, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-03-07 | +7.2% | −23.2% | +30.4% | PUMP, RAY, RENDER, ORCA, GEOD, MPLX | JUP, ORE, PYTH, MET, JTO, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | +29.1% | +14.1% | +15.0% | PUMP, RAY, PYTH, ORCA, MPLX | JUP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-05-06 | −19.8% | −9.1% | −10.7% | PUMP, RAY, PYTH, MPLX | JUP, ORE, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-06-05 | +44.2% | +12.6% | +31.6% | PUMP, JUP, RAY, MPLX | ORE, PYTH, RENDER, MET, ORCA, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | −12.0% | −11.8% | −0.2% | PUMP, JUP, RAY, ORCA, MPLX | ORE, PYTH, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-08-04 | +22.2% | +20.5% | +1.7% | JUP, RAY, MET, ORCA, MPLX | PUMP, ORE, PYTH, RENDER, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-09-03 | +71.4% | +46.3% | +25.0% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-10-03 | −12.0% | −13.6% | +1.6% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |
| 2026-11-02 | −17.3% | −20.3% | +3.0% | JUP, RAY, PYTH, ORCA, MPLX | PUMP, ORE, RENDER, MET, JTO, GEOD, DBR, KMNO, DRIFT, CLOUD, PRCL |

### 16.8 Setiap periode: sepertiga atas melawan sepertiga bawah menurut hasil bersih (`net`)

| Mulai | Token | Sepertiga atas | Sepertiga bawah | Semua | Selisih | Anggota atas | Anggota bawah |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2025-04-11 | 11 | +76.6% | +65.7% | +53.0% | +11.0% | CLOUD, RAY, KMNO | PRCL, GEOD, JUP |
| 2025-05-11 | 11 | −12.9% | −23.1% | −19.4% | +10.2% | RAY, CLOUD, MPLX | GEOD, PRCL, DBR |
| 2025-06-10 | 11 | −14.3% | +33.3% | +0.3% | −47.6% | RAY, GEOD, CLOUD | PRCL, KMNO, DBR |
| 2025-07-10 | 11 | +16.3% | −1.6% | +9.8% | +17.9% | RAY, GEOD, MPLX | DBR, KMNO, CLOUD |
| 2025-08-09 | 11 | −0.3% | −3.8% | +0.9% | +3.5% | RAY, ORCA, GEOD | KMNO, DRIFT, CLOUD |
| 2025-09-08 | 12 | −6.8% | +36.0% | +11.2% | −42.8% | RAY, MPLX, ORCA, RENDER | PRCL, DRIFT, KMNO, CLOUD |
| 2025-10-08 | 13 | −42.4% | −25.7% | −34.7% | −16.7% | MPLX, RAY, ORCA, PYTH | JTO, DBR, KMNO, CLOUD |
| 2025-11-07 | 14 | −20.9% | −16.0% | −20.8% | −4.9% | PUMP, MPLX, RAY, ORCA | PRCL, DBR, KMNO, GEOD |
| 2025-12-07 | 14 | −9.9% | −5.9% | +0.7% | −4.1% | PUMP, MPLX, JUP, RAY | DBR, DRIFT, KMNO, GEOD |
| 2026-01-06 | 14 | −29.9% | −34.0% | −31.4% | +4.0% | PUMP, MPLX, RAY, JUP | JTO, DBR, KMNO, DRIFT |
| 2026-02-05 | 16 | −10.0% | −8.0% | −9.1% | −2.0% | PUMP, MPLX, GEOD, ORE, MET | PRCL, JTO, DBR, KMNO, DRIFT |
| 2026-03-07 | 16 | +0.2% | −11.8% | −11.8% | +12.0% | PUMP, GEOD, MPLX, RAY, ORCA | PRCL, JTO, JUP, DBR, KMNO |
| 2026-04-06 | 16 | +29.1% | +12.1% | +18.8% | +17.0% | PUMP, MPLX, RAY, ORCA, PYTH | JTO, JUP, DBR, KMNO, GEOD |
| 2026-05-06 | 16 | −15.9% | +3.2% | −11.8% | −19.1% | PUMP, MPLX, RAY, PYTH, RENDER | JTO, MET, DBR, KMNO, GEOD |
| 2026-06-05 | 16 | +32.5% | +18.8% | +20.5% | +13.6% | PUMP, MPLX, RAY, JUP, RENDER | DBR, KMNO, PYTH, GEOD, DRIFT |
| 2026-07-05 | 16 | −12.0% | −13.0% | −11.8% | +1.0% | PUMP, MPLX, JUP, RAY, ORCA | JTO, DBR, KMNO, PYTH, DRIFT |
| 2026-08-04 | 16 | +22.2% | +12.3% | +21.0% | +9.8% | MPLX, JUP, RAY, ORCA, MET | JTO, DBR, KMNO, PYTH, PRCL |
| 2026-09-03 | 16 | +71.4% | +40.0% | +54.2% | +31.3% | MPLX, JUP, RAY, ORCA, PYTH | DBR, KMNO, DRIFT, PUMP, PRCL |
| 2026-10-03 | 16 | −12.0% | −20.7% | −13.1% | +8.7% | MPLX, RAY, ORCA, JUP, PYTH | DBR, KMNO, DRIFT, PUMP, PRCL |
| 2026-11-02 | 16 | −17.3% | −18.8% | −19.3% | +1.5% | RAY, ORCA, JUP, MPLX, PYTH | DBR, KMNO, PUMP, DRIFT, GEOD |

### 16.9 Setiap periode: sepertiga atas melawan sepertiga bawah menurut hasil di permukaan (`headline`)

| Mulai | Token | Sepertiga atas | Sepertiga bawah | Semua | Selisih | Anggota atas | Anggota bawah |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2025-04-11 | 11 | +49.0% | +70.7% | +53.0% | −21.7% | MPLX, JUP, ORCA | DRIFT, CLOUD, PRCL |
| 2025-05-11 | 11 | −22.6% | −12.6% | −19.4% | −10.1% | MPLX, JUP, GEOD | DRIFT, CLOUD, PRCL |
| 2025-06-10 | 11 | −9.9% | −7.6% | +0.3% | −2.3% | MPLX, JUP, GEOD | DRIFT, CLOUD, PRCL |
| 2025-07-10 | 11 | +16.3% | +6.1% | +9.8% | +10.2% | MPLX, RAY, GEOD | DRIFT, CLOUD, PRCL |
| 2025-08-09 | 11 | +23.5% | −8.7% | +0.9% | +32.2% | RAY, MPLX, GEOD | DRIFT, CLOUD, PRCL |
| 2025-09-08 | 12 | +7.2% | +36.0% | +11.2% | −28.8% | DBR, RAY, GEOD, MPLX | KMNO, DRIFT, CLOUD, PRCL |
| 2025-10-08 | 13 | −31.0% | −33.4% | −34.7% | +2.4% | DBR, MPLX, GEOD, RAY | KMNO, DRIFT, CLOUD, PRCL |
| 2025-11-07 | 14 | −28.9% | −17.5% | −20.8% | −11.4% | PUMP, MPLX, DBR, RAY | KMNO, DRIFT, CLOUD, PRCL |
| 2025-12-07 | 14 | −12.6% | +2.2% | +0.7% | −14.9% | PUMP, MPLX, DBR, JUP | KMNO, DRIFT, CLOUD, PRCL |
| 2026-01-06 | 14 | −20.7% | −42.5% | −31.4% | +21.8% | PUMP, MPLX, DBR, GEOD | KMNO, DRIFT, CLOUD, PRCL |
| 2026-02-05 | 16 | −10.0% | −11.6% | −9.1% | +1.6% | ORE, PUMP, MET, MPLX, GEOD | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-03-07 | 16 | −5.2% | −28.5% | −11.8% | +23.4% | ORE, PUMP, GEOD, MPLX, RAY | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-04-06 | 16 | +15.4% | +5.7% | +18.8% | +9.7% | ORE, PUMP, MPLX, GEOD, DBR | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-05-06 | 16 | +6.0% | −19.6% | −11.8% | +25.6% | ORE, PUMP, GEOD, MPLX, DBR | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-06-05 | 16 | +37.8% | +7.8% | +20.5% | +30.0% | PUMP, ORE, GEOD, MPLX, DBR | JTO, KMNO, DRIFT, CLOUD, PRCL |
| 2026-07-05 | 16 | −14.6% | −3.5% | −11.8% | −11.1% | ORE, PUMP, DBR, GEOD, MPLX | PYTH, KMNO, DRIFT, CLOUD, PRCL |
| 2026-08-04 | 16 | +28.4% | +25.6% | +21.0% | +2.8% | ORE, PUMP, MPLX, GEOD, DBR | PYTH, KMNO, DRIFT, CLOUD, PRCL |
| 2026-09-03 | 16 | +49.9% | +58.6% | +54.2% | −8.6% | ORE, PUMP, MPLX, GEOD, DBR | MET, KMNO, DRIFT, CLOUD, PRCL |
| 2026-10-03 | 16 | −5.2% | −21.6% | −13.1% | +16.4% | ORE, PUMP, GEOD, RAY, DBR | RENDER, KMNO, DRIFT, CLOUD, PRCL |
| 2026-11-02 | 16 | −22.5% | −10.6% | −19.3% | −11.8% | ORE, PUMP, RAY, DBR, GEOD | RENDER, KMNO, DRIFT, CLOUD, PRCL |

---

## 17. Bahasa: 249, dipilih otomatis

### 17.1 Bahasa yang dipakai saat halaman dibuka

Pengunjung tidak perlu mencari menu bahasa. Bahasa awal dipilih dengan urutan berikut, dan aturan pertama yang memberi jawaban yang menang:

| Urutan | Aturan | Disimpan? |
|---:|---|---|
| 1 | `?lang=<kode>` di alamat, misalnya `?lang=en` | Ya, seperti dipilih dari menu |
| 2 | Bahasa yang sebelumnya dipilih pengunjung di menu (`ballast.lang` di local storage) | Sudah tersimpan |
| 3 | Negara pengunjung dari `/api/locale`, dengan mengutamakan bahasa browser yang dipakai di negara itu | Tidak |
| 4 | Bahasa browser pertama yang tersedia di Ballast (`navigator.languages`) | Tidak |
| 5 | Inggris | Tidak |

Aturan 3 berjalan setelah halaman pertama kali tampil: halaman dimulai dengan bahasa browser (aturan 4), bertanya negara ke `/api/locale`, lalu berganti sekali kalau negara itu memerlukan bahasa lain. Hanya pilihan yang dibuat pengunjung yang disimpan, jadi pelancong yang membuka halaman di negara lain akan mendapat bahasa negara itu pada kunjungan berikutnya, kecuali ia pernah memilih bahasa sendiri.

Contoh (masing-masing dicakup `tests/locale.test.mjs` atau dicek di situs produksi dengan browser sungguhan dan jawaban negara yang disimulasikan):

| Negara | Bahasa browser | Halaman terbuka dalam |
|---|---|---|
| Amerika Serikat | Inggris (`en-US`) | Inggris |
| Amerika Serikat | Prancis (`fr-FR`) | Inggris (Prancis bukan bahasa AS di tabel negara) |
| Amerika Serikat | Spanyol (`es-US`) | Spanyol (bahasa Spanyol dipakai di AS) |
| Prancis | Inggris | Prancis |
| Jerman | apa pun | Jerman |
| Tiongkok | Mandarin (`zh-CN`) | Mandarin (Sederhana) |
| Taiwan | Mandarin (`zh-TW`) | Mandarin (Tradisional) |
| Arab Saudi | Inggris | Arab |
| Uni Emirat Arab | Arab (`ar-AE`) | Arab |
| Israel | Ibrani (`he-IL`) | Ibrani |
| Jepang | Jepang | Jepang |
| Indonesia | Indonesia | Bahasa Indonesia |
| Swiss | Prancis (`fr-CH`) | Prancis (bahasa browser termasuk bahasa Swiss) |
| Belgia | Prancis (`fr-BE`) | Prancis |
| Kanada | Prancis (`fr-CA`) | Prancis (Kanada) |
| Kanada | Inggris (`en-CA`) | Inggris |
| Portugal | apa pun | Portugis (Portugal) |
| Tidak diketahui (pengembangan lokal) | Prancis | Prancis (tidak ada jawaban negara, bahasa browser tetap) |

### 17.2 Mencocokkan tag browser dengan bahasa yang tersedia

`matchTag()` mencoba tag lengkap, lalu bahasa ditambah aksara atau wilayah, lalu bahasanya saja: `zh-Hant-TW` → `zh-hant` → `zh`. Beberapa kode browser berbeda dari nama file terjemahannya:

| Kode browser | Tersedia sebagai |
|---|---|
| `zh`, `zh-Hans` | `zh-CN` |
| `zh-HK`, `zh-MO`, `zh-Hant` | `zh-TW` |
| `he` | `iw` |
| `jv` | `jw` |
| `nb`, `nn` | `no` |
| `fil` | `tl` |

Varian wilayah yang punya file sendiri menang atas bahasa dasarnya: `fr-CA` membuka Prancis (Kanada), `pt-PT` membuka Portugis (Portugal).

### 17.3 Hanya permintaan terakhir yang berlaku

Terjemahan selain Inggris dan Indonesia diambil saat dibutuhkan. Kalau dua pergantian bahasa tumpang tindih (misalnya file bahasa browser masih dimuat ketika jawaban negara tiba), aplikasi hanya mengingat permintaan terbaru dan mengabaikan yang lebih lama ketika selesai. Tanpa pengaman itu, file Prancis yang lambat bisa menimpa bahasa Inggris yang dipilih aturan negara sesaat kemudian; kasus ini sudah direproduksi di produksi dengan file yang sengaja diperlambat dan sudah diperbaiki.

### 17.4 Kanan ke kiri dan format lokal

- Arab, Ibrani, Persia (dan Dari), Urdu, Pashto, Sindhi, Uyghur, Yiddish, Dhivehi, Kurdi Sorani, Baluchi, dan Kashmiri memasang `dir="rtl"` pada halaman. Lembar detail lalu muncul dari kiri.
- Angka, uang, dan tanggal memakai formatter `Intl` browser untuk bahasa yang dipilih (`1.234,5` dalam bahasa Jerman, dan angka khas lokal itu kalau ada). Lokal yang tidak dikenal kembali ke `en-US`.
- Atribut `lang` pada elemen `<html>` mengikuti bahasa yang dipilih, jadi pembaca layar melafalkan teksnya dengan benar.

### 17.5 Cara terjemahan dibuat

- **Inggris** (`src/i18n/en.ts`) adalah sumbernya. **Bahasa Indonesia** (`src/i18n/id.ts`) ditulis dan dicek manual. Keduanya dibundel bersama halaman.
- **247** bahasa lainnya diterjemahkan mesin sekali oleh `scripts/translate.mjs` dari kamus Inggris (158 teks) dan disimpan masing-masing sebagai satu file di `public/i18n/` (misalnya `fr.json` berukuran 11,948 byte, `ar.json` 14,676 byte). Sebuah file hanya diunduh ketika bahasanya dipakai.
- Sebelum diterjemahkan, istilah produk (Ballast, CoinGecko, DefiLlama, Solana, SHA-256, P/E, FDV, devnet, mainnet, nama wallet, ke-16 simbol token, `365/90`, `t =`) diganti dengan token pelindung, dan lubang bernomor (`{0}`, `{1}`) dicek setelahnya. Teks yang lubang atau istilah terlindungnya tidak selamat tetap dibiarkan dalam bahasa Inggris, daripada mengirim kalimat yang rusak.
- Skrip menerjemahkan dalam kelompok 40 teks, menjalankan tiga bahasa sekaligus, mencoba ulang dengan jeda yang makin panjang, dan pada putaran berikutnya hanya menerjemahkan teks yang belum ada di sebuah file.
- Halaman terjemahan mesin membawa catatan singkat di menu bahasa: "Terjemahan mesin. Angka, nama token, dan rumus tetap dalam bentuk aslinya."

### 17.6 Ke-249 bahasa

| Kode dan bahasa | Kode dan bahasa | Kode dan bahasa | Kode dan bahasa |
|---|---|---|---|
| `en` English (dicek manual) | `fo` Faroese | `li` Limburgish | `nso` Sepedi |
| `id` Indonesian (dicek manual) | `fj` Fijian | `ln` Lingala | `sr` Serbian |
| `ab` Abkhaz | `tl` Filipino | `lt` Lithuanian | `st` Sesotho |
| `ace` Acehnese | `fi` Finnish | `lmo` Lombard | `crs` Seychellois Creole |
| `ach` Acholi | `fon` Fon | `lg` Luganda | `shn` Shan |
| `aa` Afar | `fr` French | `luo` Luo | `sn` Shona |
| `af` Afrikaans | `fr-CA` French (Canada) | `lb` Luxembourgish | `scn` Sicilian |
| `sq` Albanian | `fy` Frisian | `mk` Macedonian | `szl` Silesian |
| `alz` Alur | `fur` Friulian | `mad` Madurese | `sd` Sindhi |
| `am` Amharic | `ff` Fulani | `mai` Maithili | `si` Sinhala |
| `ar` Arabic | `gaa` Ga | `mak` Makassar | `sk` Slovak |
| `hy` Armenian | `gl` Galician | `mg` Malagasy | `sl` Slovenian |
| `as` Assamese | `ka` Georgian | `ms` Malay | `so` Somali |
| `av` Avar | `de` German | `ms-Arab` Malay (Jawi) | `es` Spanish |
| `awa` Awadhi | `el` Greek | `ml` Malayalam | `su` Sundanese |
| `ay` Aymara | `gn` Guarani | `mt` Maltese | `sus` Susu |
| `az` Azerbaijani | `gu` Gujarati | `mam` Mam | `sw` Swahili |
| `ban` Balinese | `ht` Haitian Creole | `gv` Manx | `ss` Swati |
| `bal` Baluchi | `cnh` Hakha Chin | `mi` Maori | `sv` Swedish |
| `bm` Bambara | `ha` Hausa | `mr` Marathi | `ty` Tahitian |
| `bci` Baoulé | `haw` Hawaiian | `mh` Marshallese | `tg` Tajik |
| `ba` Bashkir | `iw` Hebrew | `mwr` Marwadi | `ber-Latn` Tamazight |
| `eu` Basque | `hil` Hiligaynon | `mfe` Mauritian Creole | `ber` Tamazight (Tifinagh) |
| `btx` Batak Karo | `hi` Hindi | `chm` Meadow Mari | `ta` Tamil |
| `bts` Batak Simalungun | `hmn` Hmong | `mni-Mtei` Meiteilon (Manipuri) | `tt` Tatar |
| `bbc` Batak Toba | `hu` Hungarian | `min` Minang | `te` Telugu |
| `be` Belarusian | `hrx` Hunsrik | `lus` Mizo | `tet` Tetum |
| `bem` Bemba | `iba` Iban | `mn` Mongolian | `th` Thai |
| `bn` Bengali | `is` Icelandic | `my` Myanmar (Burmese) | `bo` Tibetan |
| `bew` Betawi | `ig` Igbo | `nhe` Nahuatl (Eastern Huasteca) | `ti` Tigrinya |
| `bho` Bhojpuri | `ilo` Ilocano | `ndc-ZW` Ndau | `tiv` Tiv |
| `bik` Bikol | `iu-Latn` Inuktut (Latin) | `nr` Ndebele (South) | `tpi` Tok Pisin |
| `bs` Bosnian | `iu` Inuktut (Syllabics) | `new` Nepalbhasa (Newari) | `to` Tongan |
| `br` Breton | `ga` Irish | `ne` Nepali | `lua` Tshiluba |
| `bg` Bulgarian | `it` Italian | `bm-Nkoo` NKo | `ts` Tsonga |
| `bua` Buryat | `jam` Jamaican Patois | `no` Norwegian | `tn` Tswana |
| `yue` Cantonese | `ja` Japanese | `nus` Nuer | `tcy` Tulu |
| `ca` Catalan | `jw` Javanese | `oc` Occitan | `tum` Tumbuka |
| `ceb` Cebuano | `kac` Jingpo | `or` Odia (Oriya) | `tr` Turkish |
| `ch` Chamorro | `kl` Kalaallisut | `om` Oromo | `tk` Turkmen |
| `ce` Chechen | `kn` Kannada | `os` Ossetian | `tyv` Tuvan |
| `ny` Chichewa | `kr` Kanuri | `pag` Pangasinan | `ak` Twi |
| `zh-CN` Chinese (Simplified) | `pam` Kapampangan | `pap` Papiamento | `udm` Udmurt |
| `zh-TW` Chinese (Traditional) | `kk` Kazakh | `ps` Pashto | `uk` Ukrainian |
| `chk` Chuukese | `kha` Khasi | `fa` Persian | `ur` Urdu |
| `cv` Chuvash | `km` Khmer | `pl` Polish | `ug` Uyghur |
| `co` Corsican | `cgg` Kiga | `pt` Portuguese (Brazil) | `uz` Uzbek |
| `crh` Crimean Tatar (Cyrillic) | `kg` Kikongo | `pt-PT` Portuguese (Portugal) | `ve` Venda |
| `crh-Latn` Crimean Tatar (Latin) | `rw` Kinyarwanda | `pa` Punjabi (Gurmukhi) | `vec` Venetian |
| `hr` Croatian | `ktu` Kituba | `pa-Arab` Punjabi (Shahmukhi) | `vi` Vietnamese |
| `cs` Czech | `trp` Kokborok | `qu` Quechua | `war` Waray |
| `da` Danish | `kv` Komi | `kek` Qʼeqchiʼ | `cy` Welsh |
| `fa-AF` Dari | `gom` Konkani | `rom` Romani | `wo` Wolof |
| `dv` Dhivehi | `ko` Korean | `ro` Romanian | `xh` Xhosa |
| `din` Dinka | `kri` Krio | `rn` Rundi | `sah` Yakut |
| `doi` Dogri | `ku` Kurdish (Kurmanji) | `ru` Russian | `yi` Yiddish |
| `dov` Dombe | `ckb` Kurdish (Sorani) | `se` Sami (North) | `yo` Yoruba |
| `nl` Dutch | `ky` Kyrgyz | `sm` Samoan | `yua` Yucatec Maya |
| `dyu` Dyula | `lo` Lao | `sg` Sango | `zap` Zapotec |
| `dz` Dzongkha | `ltg` Latgalian | `sa` Sanskrit | `zu` Zulu |
| `eo` Esperanto | `la` Latin | `sat-Latn` Santali (Latin) |  |
| `et` Estonian | `lv` Latvian | `sat` Santali (Ol Chiki) |  |
| `ee` Ewe | `lij` Ligurian | `gd` Scots Gaelic |  |

### 17.7 Tabel negara (180 negara)

Bahasa pertama yang tercantum untuk sebuah negara adalah bawaannya; bahasa lain yang tercantum menang kalau browser memintanya.

| Negara → bahasa | Negara → bahasa | Negara → bahasa | Negara → bahasa |
|---|---|---|---|
| `AD` → `ca` | `EC` → `es` `qu` | `LB` → `ar` `fr` | `PY` → `es` `gn` |
| `AE` → `ar` | `EE` → `et` | `LI` → `de` | `QA` → `ar` |
| `AF` → `ps` `fa` | `EG` → `ar` | `LK` → `si` `ta` | `RO` → `ro` |
| `AL` → `sq` | `ER` → `ti` `ar` | `LR` → `en` | `RS` → `sr` |
| `AM` → `hy` | `ES` → `es` `ca` `eu` `gl` | `LS` → `st` `en` | `RU` → `ru` |
| `AO` → `pt` | `ET` → `am` `om` `ti` | `LT` → `lt` | `RW` → `rw` `en` `fr` |
| `AR` → `es` | `FI` → `fi` `sv` | `LU` → `lb` `fr` `de` | `SA` → `ar` |
| `AT` → `de` | `FJ` → `en` `fj` | `LV` → `lv` | `SD` → `ar` `en` |
| `AU` → `en` | `FO` → `fo` | `LY` → `ar` | `SE` → `sv` |
| `AZ` → `az` | `FR` → `fr` | `MA` → `ar` `fr` | `SG` → `en` `zh-CN` `ms` `ta` |
| `BA` → `bs` | `GA` → `fr` | `MC` → `fr` | `SI` → `sl` |
| `BD` → `bn` | `GB` → `en` `cy` `gd` | `MD` → `ro` | `SK` → `sk` |
| `BE` → `nl` `fr` `de` | `GE` → `ka` | `ME` → `sr` | `SL` → `en` `kri` |
| `BF` → `fr` | `GH` → `en` `ak` `ee` | `MG` → `mg` `fr` | `SN` → `fr` `wo` |
| `BG` → `bg` | `GL` → `kl` | `MK` → `mk` | `SO` → `so` `ar` |
| `BH` → `ar` | `GM` → `en` | `ML` → `fr` `bm` | `SR` → `nl` |
| `BI` → `rn` `fr` | `GN` → `fr` | `MM` → `my` | `SS` → `en` |
| `BJ` → `fr` | `GQ` → `es` | `MN` → `mn` | `SV` → `es` |
| `BN` → `ms` | `GR` → `el` | `MO` → `zh-TW` `pt` | `SY` → `ar` |
| `BO` → `es` `qu` `ay` | `GT` → `es` | `MR` → `ar` | `SZ` → `en` |
| `BR` → `pt` | `GW` → `pt` | `MT` → `mt` `en` | `TD` → `fr` `ar` |
| `BT` → `en` | `HK` → `zh-TW` `en` | `MU` → `mfe` `en` `fr` | `TG` → `fr` `ee` |
| `BW` → `en` | `HN` → `es` | `MV` → `dv` | `TH` → `th` |
| `BY` → `be` `ru` | `HR` → `hr` | `MW` → `en` `ny` | `TJ` → `tg` `ru` |
| `BZ` → `en` `es` | `HT` → `ht` `fr` | `MX` → `es` | `TL` → `tet` `pt` |
| `CA` → `en` `fr` | `HU` → `hu` | `MY` → `ms` `en` | `TM` → `tk` |
| `CD` → `fr` `ln` | `ID` → `id` `jv` `su` | `MZ` → `pt` | `TN` → `ar` `fr` |
| `CF` → `fr` `sg` | `IE` → `en` `ga` | `NA` → `en` `af` | `TO` → `to` `en` |
| `CG` → `fr` `ln` | `IL` → `he` `ar` | `NE` → `fr` `ha` | `TR` → `tr` |
| `CH` → `de` `fr` `it` | `IN` → `hi` `en` `bn` `te` `mr` `ta` `ur` `gu` `kn` `ml` `or` `pa` `as` | `NG` → `en` `ha` `yo` `ig` | `TT` → `en` |
| `CI` → `fr` | `IQ` → `ar` `ckb` | `NI` → `es` | `TW` → `zh-TW` |
| `CL` → `es` | `IR` → `fa` | `NL` → `nl` | `TZ` → `sw` `en` |
| `CM` → `fr` `en` | `IS` → `is` | `NO` → `no` | `UA` → `uk` |
| `CN` → `zh-CN` | `IT` → `it` | `NP` → `ne` | `UG` → `en` `sw` `lg` |
| `CO` → `es` | `JM` → `en` | `NZ` → `en` `mi` | `US` → `en` `es` |
| `CR` → `es` | `JO` → `ar` | `OM` → `ar` | `UY` → `es` |
| `CU` → `es` | `JP` → `ja` | `PA` → `es` | `UZ` → `uz` |
| `CV` → `pt` | `KE` → `en` `sw` | `PE` → `es` `qu` | `VA` → `it` |
| `CY` → `el` `tr` | `KG` → `ky` `ru` | `PG` → `en` `tpi` | `VE` → `es` |
| `CZ` → `cs` | `KH` → `km` | `PH` → `en` `tl` `ceb` | `VN` → `vi` |
| `DE` → `de` | `KP` → `ko` | `PK` → `ur` `en` `pa` | `WS` → `sm` `en` |
| `DJ` → `fr` `ar` `so` | `KR` → `ko` | `PL` → `pl` | `YE` → `ar` |
| `DK` → `da` | `KW` → `ar` | `PR` → `es` `en` | `ZA` → `en` `af` `zu` `xh` |
| `DO` → `es` | `KZ` → `kk` `ru` | `PS` → `ar` | `ZM` → `en` |
| `DZ` → `ar` `fr` | `LA` → `lo` | `PT` → `pt-PT` `pt` | `ZW` → `en` `sn` |

---

## 18. Tema, gerak, dan aksesibilitas

### 18.1 Dua tema

| | Gelap (bawaan) | Terang |
|---|---|---|
| Suasana | Laut dalam di malam hari: latar biru tua, aksen amber | Kertas peta: latar putih gading yang hangat, aksen yang sama |
| Warna bilah browser (`theme-color`) | `#07151b` | `#f2eee4` |
| Disimpan sebagai | `ballast.theme = "dark"` | `ballast.theme = "light"` |

Skrip kecil di dalam `index.html` menerapkan tema tersimpan sebelum halaman pertama kali digambar, jadi halaman tidak pernah berkedip dengan tema yang salah. Saklar di header menggeser kenop bergambar matahari atau bulan. Di browser yang mendukung View Transitions, tema baru menyebar sebagai lingkaran dari saklar; di browser lain warnanya bertransisi sekitar 220 ms; kalau pengunjung memilih gerak yang dikurangi, perubahannya langsung.

### 18.2 Huruf

Fraunces (judul dan angka besar), Inter (teks), dan JetBrains Mono (alamat, hash, kode), dimuat dari Google Fonts dengan `display=swap`.

### 18.3 Gerak

| Gerak | Di mana | Dengan "kurangi gerak" |
|---|---|---|
| Kapal bergoyang di garis air, tenggelam atau naik mengikuti hasil bersih | Hero | Diam |
| Bagian halaman memudar dan naik saat digulir | Seluruh halaman | Langsung tampil |
| Baris papan muncul satu per satu, berjarak 35 ms | Papan | Langsung |
| Lembar muncul bergeser | Lembar detail | Langsung |
| Denyut cincin, titik yang mengorbit, tanda centang yang tergambar sendiri | Sambungan wallet | Langsung ke keadaan akhir |
| Lingkaran tema baru | Saklar tema | Pergantian warna biasa |

Aturan CSS-nya berlaku global: di bawah `prefers-reduced-motion: reduce`, setiap animasi dan transisi dipotong menjadi 1 ms dan hanya berjalan sekali.

### 18.4 Aksesibilitas

- Tautan "Langsung ke isi" adalah elemen pertama yang bisa disorot.
- Setiap kontrol adalah tombol atau tautan sungguhan dan bisa dipakai dengan keyboard; daftar bahasa mendukung ↑, ↓, Enter, dan Escape.
- Kolom yang bisa diurutkan membawa `aria-sort`; tombol filter dan pemilih token hero membawa `aria-pressed`.
- Lembar detail memindahkan fokus ke dalam saat terbuka, tertutup dengan Escape, dan mengembalikan fokus ke baris yang membukanya.
- Kalimat kunci di hero berada di live region, jadi pembaca layar mengumumkannya ketika token lain dipilih.
- Penilaian selalu ditulis dengan kata di samping warnanya, jadi warna tidak pernah menjadi satu-satunya tanda.

---

## 19. Privasi dan keamanan

### 19.1 Yang disimpan Ballast

| Di mana | Apa | Kapan |
|---|---|---|
| Browser pengunjung, local storage | `ballast.theme` | Ketika tema diganti |
| Browser pengunjung, local storage | `ballast.lang` | Hanya ketika bahasa dipilih di menu atau diatur dengan `?lang=` |
| Server Ballast | Tidak ada | Ballast tidak punya database, akun, cookie, atau skrip analitik |

### 19.2 Yang keluar dari browser

| Permintaan | Membawa | Dikirim ke |
|---|---|---|
| `/api/wallet?owner=…` | Alamat wallet (yang tersambung atau ditempel) | Route Ballast, lalu RPC Solana mainnet |
| `/api/check?mint=…` | Alamat mint | Route Ballast, lalu CoinGecko, DefiLlama, dan Solana mainnet |
| `/api/locale` | Tidak ada selain permintaannya sendiri | Route Ballast, yang hanya mengembalikan kode negara yang ditempelkan Vercel |
| Verifikasi sekarang | Signature transaksi publik | `api.devnet.solana.com` |
| Huruf dan logo | Tidak ada data pribadi | Google Fonts, CDN gambar CoinGecko |

Alamat wallet dan mint adalah data onchain publik. Alamat itu diteruskan ke RPC dan tidak disimpan oleh Ballast; seperti permintaan web lainnya, alamat itu bisa muncul di log permintaan standar penyedia hosting.

### 19.3 Wallet

Hanya membaca, sejak rancangannya. Ballast meminta kunci publik wallet dan tidak ada yang lain; tidak ada pemanggilan untuk menandatangani pesan atau transaksi di mana pun dalam kode. "Putuskan" mengakhiri sesi di wallet adapter.

### 19.4 Key dan rahasia

- Key CoinGecko hanya ada sebagai variabel lingkungan server. Key dikirim lewat header, dibuang dari pesan galat, tidak pernah dicatat di log, dan tidak pernah dikirim ke browser.
- `.env` diabaikan oleh git. `.env.example` berisi nama variabel dan komentar, tanpa nilai.
- Keypair devnet untuk pengecapan dibaca dari path file saat pengecapan dan tidak pernah dicetak atau di-commit. Repositori tidak berisi secret key apa pun.

### 19.5 Pengecekan masukan dan batas

- Alamat dicek terhadap alfabet base58 dan panjang 32 sampai 44 karakter di halaman dan sekali lagi di server, sebelum ada panggilan jaringan. Selain itu dijawab HTTP 400.
- Setiap route menjawab dengan header cache, jadi permintaan berulang dilayani dari cache Vercel, tidak sampai ke CoinGecko atau Solana lagi.
- Route API mengembalikan teks galat tetapi tidak pernah stack trace atau nilai variabel lingkungan.

### 19.6 Melaporkan masalah

Buka issue di repositori GitHub. Untuk hal yang sensitif, buka issue yang meminta saluran pribadi tanpa menyertakan rinciannya.

---

## 20. Menjalankan di komputer sendiri

### 20.1 Kebutuhan

- Node.js 20 atau lebih baru dan npm.
- Opsional: key CoinGecko Pro API untuk route langsung (`/api/snapshot`, `/api/check`). Tanpa key, halaman berjalan dengan snapshot yang dicap dan route wallet tetap bekerja.

### 20.2 Langkah

```bash
git clone https://github.com/bryankwandou/ballast.git
cd ballast
npm install
cp .env.example .env        # lalu isi key Anda setelah COINGECKO_API_KEY=
npm run dev                 # terbuka di http://localhost:5173
```

Server pengembangan menyajikan keempat route `api/*.js` sendiri (plugin kecil di `vite.config.ts`) dan memuat `.env` ke dalamnya, jadi semuanya bekerja seperti di produksi. `/api/locale` menjawab `{ "country": null }` di lokal, jadi halaman mengikuti bahasa browser.

### 20.3 Variabel lingkungan

| Variabel | Dibutuhkan untuk | Bawaan |
|---|---|---|
| `COINGECKO_API_KEY` | `npm run data`, `/api/snapshot`, `/api/check` | tidak ada (route langsung menjawab 502 tanpa key) |
| `SOLANA_RPC_URL` | Pembacaan mint dan wallet di mainnet | `https://api.mainnet-beta.solana.com` |
| `BALLAST_DEVNET_KEYPAIR` | Hanya `npm run attest`: path ke file JSON keypair devnet | `~/.config/solana/id.json` |
| `SOLANA_DEVNET_RPC` | Hanya `npm run attest` | `https://api.devnet.solana.com` |

### 20.4 Skrip npm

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

## 21. Membangun ulang data dan mencapnya lagi

```bash
npm run data      # tarik CoinGecko + DefiLlama + Solana, tulis public/data/*.json
npm test          # mesin hitung dan route tetap sepakat
npm run attest    # satu transaksi Memo di devnet berisi kedua hash
```

Yang dicetak `npm run data`: satu simbol per token begitu selesai, `CoinGecko calls: 33`, ukuran peta slug, tabel berisi kapitalisasi pasar, pendapatan pemegang, dilusi, hasil di permukaan dan bersih, penilaian, mint authority, dan selisih suplai per token, serta baris ringkasan dari kelima uji balik. Skrip ini juga menulis grafik dan deret pendapatan mentah ke `.cache/` (diabaikan git), yang dipakai bagian 7.6.

Yang dibutuhkan dan dilakukan `npm run attest`:

1. `BALLAST_DEVNET_KEYPAIR` yang menunjuk ke file keypair devnet dengan sedikit SOL devnet (satu cap berbiaya 5,000 lamport; skrip menolak mengirim kalau saldo di bawah 10,000).
2. Skrip menghitung ulang hash snapshot dan berhenti kalau tidak sama dengan field `sha256` di dalam file.
3. Skrip mengirim memo, menunggu konfirmasi, mencetak signature, tautan Explorer, penanda tangan, dan saldo sebelumnya, lalu menulis `public/data/attest.json`.

Urutan itu penting: cap setelah perubahan terakhir pada `snapshot.json` dan `backtest.json`. Setiap perubahan setelahnya pada salah satu file membuat "Verifikasi sekarang" melaporkan "Tidak cocok", dan memang itulah gunanya cap. Commit ketiga file data dan `attest.json` bersama-sama, lalu deploy.

---

## 22. Deploy salinan sendiri

**Vercel (yang dipakai situs langsung).**

1. Impor repositori di Vercel. Preset framework terdeteksi sebagai Vite: perintah build `npm run build`, direktori keluaran `dist`.
2. Tambahkan `COINGECKO_API_KEY` (dan, kalau punya, `SOLANA_RPC_URL`) di Settings → Environment Variables.
3. Deploy. File di `api/` otomatis menjadi serverless function; `vercel.json` tidak diperlukan.

Dari baris perintah: `npx vercel deploy --prod` di folder yang sudah ditautkan.

**Di tempat lain.** `dist/` adalah situs statis dan bisa disajikan server web apa pun. Keempat route adalah handler Node biasa dengan tanda tangan fungsi `(req, res)` dan hanya memakai `res.statusCode`, `res.setHeader`, dan `res.end`, jadi bisa dipasang di Express, Fastify, atau server `http` polos. Di luar Vercel, `/api/locale` tidak menerima header negara dan mengembalikan `null`; halaman lalu mengikuti bahasa browser.

---

## 23. Tes dan pemeriksaan mutu

### 23.1 Tes otomatis (`npm test`, 22 dari 22 lulus)

| File | Tes |
|---|---|
| `tests/engine.test.mjs` | `at()` mengembalikan nilai terakhir pada atau sebelum t |
| | `sumBetween()` tidak memasukkan titik awal dan memasukkan titik akhir |
| | `supplyAt()` adalah kapitalisasi pasar dibagi harga |
| | Tanpa suplai baru: hasil bersih sama dengan hasil di permukaan |
| | Dilusi adalah suplai baru dikali harga hari ini, disetahunkan |
| | Suplai yang turun tidak dihitung sebagai keuntungan |
| | Ambang batas penilaian |
| | Riwayat pendapatan yang lebih pendek dari jendela tidak menghasilkan metrik |
| | `maxSupplyJump()` menemukan unlock satu hari |
| | Uji balik hanya memakai data sampai setiap tanggal mulai dan mengurutkan menurut kunci yang dipilih |
| | Buyback yang dibakar ditambahkan kembali ke suplai baru, jadi pembakaran tidak terhitung dua kali |
| | Penurunan suplai yang tidak dijelaskan pembakaran tidak dihitung sebagai keuntungan |
| `tests/locale.test.mjs` | `countryOf` hanya membaca header geo dua huruf |
| | Pengunjung dari AS membuka dalam bahasa Inggris (Spanyol hanya kalau browser meminta Spanyol) |
| | Pengunjung di tempat lain membuka dalam bahasanya sendiri |
| | Bahasa browser yang dipakai di negara itu menang atas bahasa pertama negara itu |
| | Negara yang tidak dikenal tidak memberi jawaban, jadi bahasa browser tetap |
| `tests/sources.test.mjs` | Jawaban 404 langsung gagal, tanpa mencoba ulang |
| | Batas permintaan dan galat server dicoba ulang sampai jawaban tiba |
| | Key tidak pernah muncul di pesan galat |
| `tests/wallet.test.mjs` | Id program token adalah kunci publik 32 byte yang valid |
| | Id program sama dengan SPL Token dan Token-2022 |

### 23.2 Pemeriksaan build

`npm run build` mengecek tipe seluruh front end dengan TypeScript sebelum Vite membundelnya; galat tipe menghentikan build.

### 23.3 Pemeriksaan di situs langsung

| Pemeriksaan | Hasil |
|---|---|
| `/api/snapshot` | 200, 16 baris, `live: true` |
| `/api/check` untuk JUP, W, dan Wrapped SOL | 200, penilaian `ballast`, `adrift`, `adrift` (bab 14.2) |
| `/api/wallet` untuk `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` | 200, sembilan token yang dipantau, termasuk PUMP dari Token-2022 |
| `/api/locale` | 200, `{ "country": "<dua huruf>" }`, `cache-control: private, no-store` |
| Cap | Ketiga perintah terminal di 11.5 cocok dengan memo |
| Bahasa awal | Sebelas negara dari 17.1 (US, FR, DE, CN, SA, AE, CH, CA, PT, JP, ID) di situs produksi dengan Chromium, dengan jawaban `/api/locale` disimulasikan; baris lainnya dicakup tes unit |
| Pemuatan bahasa yang tumpang tindih | File Prancis yang sengaja diperlambat tidak lagi menimpa bahasa Inggris dari aturan negara |
| Tangkapan layar | `scripts/shot.py` merender desktop gelap, desktop terang, dan ponsel gelap dengan Playwright serta mencatat galat dan peringatan konsol |

---

## 24. Mengatasi masalah

| Gejala | Kemungkinan penyebab | Yang perlu dilakukan |
|---|---|---|
| Papan menampilkan "Snapshot tersimpan", bukan "Langsung dari CoinGecko" | `/api/snapshot` gagal: tidak ada key, batas permintaan, atau CoinGecko sedang bermasalah | Buka `/api/snapshot` langsung untuk membaca galatnya; isi `COINGECKO_API_KEY`; sementara itu data yang dicap tetap bisa dipakai |
| "Wallet ini belum bisa dibaca. Coba lagi sebentar lagi." | RPC Solana publik membatasi permintaan | Tunggu satu menit, atau isi `SOLANA_RPC_URL` dengan RPC Anda sendiri |
| "Tidak ada satu pun dari 16 token yang dipantau di wallet ini." | Alamat itu tidak memegang token papan mana pun | Pakai "Cek token" untuk token lain |
| Cek token mengatakan mint tidak terdaftar | CoinGecko belum punya koin untuk mint itu | Tidak ada yang bisa diukur tanpa data pasar; coba lagi setelah CoinGecko mendaftarkannya |
| "Tidak cocok" setelah Verifikasi sekarang | File berubah setelah dicap, atau browser menyimpan salinan lama | Muat ulang tanpa cache; kalau Anda membangun ulang data, jalankan `npm run attest` lagi |
| "Solana devnet tidak bisa dihubungi" | RPC devnet sibuk atau mati | Coba lagi nanti; atau jalankan pengecekan terminal di 11.5 |
| Halaman terbuka dalam bahasa yang tidak diharapkan | Pilihan tersimpan, `?lang=` di alamat, atau aturan negara | Pilih bahasa di menu (lalu tersimpan), atau buka dengan `?lang=en`; menghapus penyimpanan situs menghapus pilihan tersimpan |
| Wallet menampilkan "Pasang" padahal sudah terpasang | Ekstensinya nonaktif atau tidak diizinkan di situs ini | Aktifkan untuk situs ini lalu muat ulang |
| `COINGECKO_API_KEY missing` dari `npm run data` | Tidak ada key di `.env` atau di lingkungan | Tambahkan key ke `.env` |
| `devnet balance too low` dari `npm run attest` | Penanda tangan punya kurang dari 10,000 lamport di devnet | Isi penanda tangan dari wallet devnet yang Anda kendalikan |
| `npm install` gagal di Vercel dengan galat lockfile | Entri di `package-lock.json` tanpa versi | Jalankan `npm install` di lokal lalu commit `package-lock.json` yang dibuat ulang |
| `sha256sum: command not found` (Windows PowerShell) | Bukan bagian dari PowerShell | Pakai Git Bash atau WSL, atau simpan filenya lalu jalankan `certutil -hashfile backtest.json SHA256` |

---

## 25. Pertanyaan yang sering diajukan

**Apakah hasil bersih negatif berarti harus menjual?**
Tidak. Angka itu mengatakan bahwa dalam 90 hari terakhir, nilai token baru yang masuk peredaran lebih besar dari yang dibayarkan protokol ke pemegang. Harga tetap bisa naik, jadwal unlock bisa berakhir, dan buyback bisa membesar. Ini fakta tentang dilusi, bukan ramalan.

**Mengapa kapitalisasi pasar, bukan nilai terdilusi penuh?**
Pemegang memiliki bagian dari token yang ada hari ini. Suplai baru diukur ketika masuk peredaran, jadi pembaginya adalah nilai token yang sudah beredar. FDV ditampilkan terpisah ("Masih terkunci") sebagai peringatan tentang suplai yang belum datang.

**Mengapa Sanctum (CLOUD) tepat 0.00%?**
DefiLlama tidak mencatat pendapatan pemegang untuknya, dan suplai beredarnya turun di jendela ini. Penurunan yang tidak dijelaskan pembakaran tidak dihitung sebagai keuntungan, jadi kedua sisi bernilai nol.

**Apakah Ballast menghitung imbalan staking?**
Imbalan yang dibayar dengan token baru adalah suplai baru dan dihitung sebagai dilusi ketika CoinGecko menghitungnya sebagai beredar. Itu sudut pandang yang benar untuk pemegang yang tidak melakukan staking; staker menerima kembali sebagian suplai itu.

**Mengapa 90 hari?**
Cukup panjang untuk meratakan hari-hari buyback tunggal, cukup pendek untuk bereaksi terhadap program buyback atau jadwal unlock baru dalam satu kuartal.

**Mengapa hanya 16 token?**
Itu token protokol Solana besar yang protokolnya dilacak DefiLlama, termasuk beberapa yang tidak membayar pemegang sama sekali, sehingga kedua sisi gambaran terlihat. Token Solana lain bisa diukur dengan "Cek token".

**Bisakah protokol membuat angkanya tampak lebih baik?**
Sebagian. Token bisa dikeluarkan dari hitungan beredar CoinGecko tanpa mengubah siapa yang bisa menjualnya. Karena itulah suplai yang turun tidak pernah dihitung sebagai keuntungan, lonjakan satu hari memicu peringatan, dan mint authority serta suplai onchain ditampilkan di samping angkanya.

**Mengapa PUMP sangat negatif?**
Sebagian besar suplai beredar barunya datang bertahap pada 15 September dan 20–21 November 2026. Kalau lonjakan itu pelepasan token sungguhan, pemegang terdilusi lebih besar dari yang mereka terima; kalau itu klasifikasi ulang, hasil bersihnya +33%. Bagian 7.4 memuat rinciannya dan bagian 7.6 memuat pengecekan yang sama untuk setiap token.

**Apakah API-nya publik?**
Ya, keempat route menjawab siapa pun. Route itu di-cache dan tanpa jaminan layanan; mohon jangan dibanjiri permintaan.

**Apakah menyambungkan wallet berbiaya atau berisiko?**
Tidak pernah ada transaksi yang dibuat. Ballast membaca kunci publik dan saldo yang memang bisa dibaca siapa pun di onchain.

**Mengapa bukti disimpan di devnet, bukan mainnet?**
Penanda waktu hanya perlu publik dan tidak bisa diubah. Devnet memberikan itu dengan gratis; mainnet hanya menambah biaya tanpa menambah bukti.

**Apa arti "porsi termakan" di atas 100%?**
Suplai baru bernilai lebih besar dari yang dibayarkan ke pemegang. Pada 2,997.8% (RENDER), suplai baru sekitar 30 kali bayarannya.

**Seberapa baru datanya?**
Papan langsung diperbarui dari CoinGecko paling sering sekali per jam. Snapshot yang dicap tetap pada 11 Desember 2026 17:33 UTC dan merupakan versi yang bisa diverifikasi.

---

## 26. Batasan dan masalah yang diketahui

- **Pendapatan pemegang hanya sebaik klasifikasi DefiLlama.** Protokol yang membayar pemegang dengan cara yang tidak dilacak DefiLlama tampil sebagai nol; revisi di sisi DefiLlama mengubah nilai masa lalu.
- **Suplai beredar adalah milik CoinGecko.** Unlock dan klasifikasi ulang terlihat sama di data pasar. Bagian 7.6 menunjukkan hasil mana yang bergantung pada satu hari.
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

## 27. Glosarium

| Istilah | Arti di Ballast |
|---|---|
| Alfabet base58 | Alfabet yang dipakai Solana untuk alamat: angka dan huruf tanpa 0, O, I, dan l |
| Bias penyintas | Menguji hanya pada aset yang masih ada, sehingga hasilnya tampak lebih bagus |
| Burn (bakar) | Mengirim token ke alamat yang tidak dikuasai siapa pun atau memusnahkannya, sehingga suplai turun |
| Buyback | Protokol membeli tokennya sendiri di pasar dengan pendapatannya |
| Devnet | Jaringan uji publik Solana; token di sana tidak punya nilai pasar |
| Dilusi / suplai baru | Nilai token yang masuk peredaran, dengan harga hari ini, per tahun |
| Disetahunkan | Mengubah jumlah 90 hari menjadi setahun dengan mengalikannya dengan 365/90 |
| FDV | Fully diluted valuation: harga × suplai maksimum atau total |
| Freeze authority | Kunci yang bisa membekukan akun token dari sebuah mint |
| Hasil bersih | (Pendapatan pemegang − suplai baru) ÷ kapitalisasi pasar |
| Hasil di permukaan | Pendapatan pemegang ÷ kapitalisasi pasar: angka yang biasa dikutip |
| Jendela tumpang tindih | Periode uji balik yang berbagi hari; membuat hasil tampak lebih pasti dari kenyataannya |
| Kapitalisasi pasar | Harga × suplai beredar |
| Mainnet | Jaringan utama Solana, tempat token punya nilai pasar |
| Masih terkunci | FDV ÷ kapitalisasi pasar − 1: seberapa banyak suplai yang belum masuk peredaran |
| Mint | Akun onchain yang mendefinisikan token: suplai, desimal, otoritas |
| Mint authority | Kunci yang bisa mencetak token baru dari sebuah mint; "dicabut" berarti tidak ada yang bisa |
| P/E | Harga terhadap laba; di sini kapitalisasi pasar ÷ pendapatan pemegang (permukaan) atau ÷ bersih (Ballast) |
| P/E Ballast | Kapitalisasi pasar ÷ (pendapatan pemegang − suplai baru); kosong kalau tidak ada sisa |
| Pendapatan pemegang | Ukuran DefiLlama untuk pendapatan yang sampai ke pemegang token: buyback, burn, pembagian |
| Porsi bakar | Bagian pendapatan pemegang yang dipakai membeli token yang lalu dibakar |
| Porsi termakan | Suplai baru ÷ pendapatan pemegang |
| Program Memo | Program Solana yang mencatat teks pendek di sebuah transaksi |
| Rasio menang | Porsi periode uji balik ketika kelompok pertama mengalahkan kelompok kedua |
| Sepertiga (tercile) | Sepertiga dari token yang sudah diurutkan |
| SHA-256 | Fungsi hash: perubahan apa pun pada file menghasilkan hash yang sama sekali berbeda |
| Slot | Satuan waktu Solana, sekitar 400 ms; dipakai untuk menandai waktu pembacaan atau transaksi |
| Statistik t | Rata-rata selisih ÷ galat bakunya; nilai di bawah 2 biasanya dibaca "bisa saja kebetulan" |
| Suplai baru kotor | Perubahan bersih suplai beredar ditambah token yang dibakar dari pendapatan pemegang |
| Suplai beredar | Token yang dihitung CoinGecko tersedia untuk diperdagangkan; di sini kapitalisasi ÷ harga |
| Token-2022 | Program token Solana yang lebih baru dengan ekstensi; dipakai PUMP |
| Unlock / cliff vesting | Tanggal ketika token terkunci milik tim, investor, atau treasury bisa dipindahkan |
| Walk-forward | Uji balik yang, pada setiap tanggal, hanya memakai data yang tersedia pada tanggal itu |

---

## 28. Struktur proyek, file per file

```text
ballast/
├── api/                        route serverless (Vercel functions; juga dipasang server pengembangan)
│   ├── _shared.js              send(), query(), origin(), isAddress()
│   ├── snapshot.js             GET /api/snapshot: papan langsung
│   ├── check.js                GET /api/check?mint=: token Solana apa pun
│   ├── wallet.js               GET /api/wallet?owner=: saldo yang dipantau (SPL Token + Token-2022)
│   └── locale.js               GET /api/locale: negara pengunjung dari header edge
├── lib/                        dipakai bersama oleh skrip, route, dan tes
│   ├── engine.mjs              hitungannya: metricsAt, verdict, eatenShare, backtest, splitTest, maxSupplyJump
│   ├── compute.mjs             buildRow(): satu baris papan dari masukan mentah; urutan byNet
│   ├── sources.mjs             klien CoinGecko, pendapatan DefiLlama, pembacaan mint Solana, percobaan ulang
│   └── universe.mjs            16 token beserta id, slug, dan porsi bakar
├── scripts/
│   ├── build-data.mjs          npm run data
│   ├── attest.mjs              npm run attest (cap Memo di devnet)
│   ├── translate.mjs           npm run i18n (247 terjemahan mesin)
│   └── shot.py                 tangkapan layar dan pengecekan konsol dengan Playwright
├── src/                        front end React 19 + TypeScript
│   ├── main.tsx                penyedia wallet (Phantom, Solflare, Coinbase, Trust, Ledger), koneksi mainnet
│   ├── App.tsx                 tata letak, pemuatan data, pilihan hero, keadaan bahasa
│   ├── Hull.tsx                kapal beranimasi di hero
│   ├── Board.tsx               tabel papan dan lembar detail
│   ├── Sections.tsx            wallet, cek token, uji balik, metode dan bukti
│   ├── WalletConnect.tsx       pemilih wallet, animasi sambungan, chip alamat
│   ├── LangPicker.tsx          daftar 249 bahasa yang bisa dicari
│   ├── ThemeToggle.tsx         saklar gelap dan terang dengan lingkaran tema
│   ├── data.ts                 tipe, format angka, verifikasi cap di browser
│   ├── index.css               semua gaya, kedua tema, aturan gerak
│   └── i18n/
│       ├── en.ts               kamus Inggris (sumber)
│       ├── id.ts               kamus Indonesia (dicek manual)
│       ├── index.ts            pemilihan bahasa, pencocokan, pemuatan, RTL
│       ├── geo.ts              tabel negara → bahasa (180 negara)
│       └── machine-list.json   247 bahasa terjemahan mesin
├── public/
│   ├── data/                   snapshot.json, backtest.json, attest.json, llama-map.json
│   ├── i18n/                   247 file terjemahan
│   ├── coingecko.png           logo atribusi
│   ├── og.png                  pratinjau media sosial
│   └── favicon.svg
├── tests/                      tes engine, locale, sources, dan wallet
├── docs/screenshots/           gambar yang dipakai README ini
├── video/                      naskah video demo, file voice-over, dan alat perekaman
├── index.html                  kerangka halaman, skrip tema sebelum tampil, tag media sosial
├── vite.config.ts              pemasangan API di pengembangan, polyfill browser untuk web3.js
├── .env.example                hanya nama variabel
└── package.json                skrip dan dependensi
```

---

## 29. Catatan perubahan

Semuanya pada 12 Desember 2026 (waktu UTC+8, sesuai catatan commit):

| Waktu | Perubahan |
|---|---|
| 12:31 | Rilis pertama: papan, hero, lembar detail, wallet, cek token, uji balik, cap devnet, 249 bahasa, dua tema |
| 12:40 | Lockfile diperbaiki supaya `npm install` di Vercel berhasil |
| 12:46 | Route wallet membaca Token-2022 dengan id program yang benar (PUMP sempat tidak terbaca); tes ditambahkan |
| 17:33 | Kunjungan pertama mengikuti bahasa browser |
| 17:54 | Kunjungan pertama mengikuti negara pengunjung, dengan mengutamakan bahasa browser yang dipakai di sana |
| 18:02 | Hanya permintaan bahasa terakhir yang diterapkan |
| Kemudian di hari yang sama | README ini dalam bahasa Inggris dan Indonesia; pengambil data berhenti mencoba ulang jawaban yang tidak mungkin berhasil (4xx), dengan tiga tes baru; bawaan keypair devnet mengikuti bawaan Solana CLI |

---

## 30. Sumber

**Riset tentang payout yield dan penerbitan saham**

- Boudoukh, J., Michaely, R., Richardson, M., dan Roberts, M. R. (2007). *On the Importance of Measuring Payout Yield: Implications for Empirical Asset Pricing.* The Journal of Finance, 62(2), 877–915.
- Pontiff, J., dan Woodgate, A. (2008). *Share Issuance and Cross-sectional Returns.* The Journal of Finance, 63(2), 921–945.

**Pemberitaan tentang buyback token**

- CoinMarketCap Academy, *Crypto Token Buybacks Hit Record $638M, but Are They Working?*
- crypto.news, *Crypto token buybacks hit record $638M in 2026.*
- CryptoSlate, *Token buybacks spent $880M last year but prices stalled anyway.*
- Token Terminal, definisi metrik (earnings sebagai pendapatan dikurangi insentif token).

**Dokumentasi data dan protokol**

- Dokumentasi CoinGecko API: https://docs.coingecko.com
- Dokumentasi DefiLlama API: https://api-docs.defillama.com
- Dokumentasi JSON-RPC Solana: https://solana.com/docs/rpc
- Program SPL Memo: https://spl.solana.com/memo
- Token-2022: https://spl.solana.com/token-2022
- Solana wallet adapter: https://github.com/anza-xyz/wallet-adapter

---

## 31. Atribusi dan penafian

- **Data pasar oleh [CoinGecko](https://www.coingecko.com/en/api).** Harga, kapitalisasi pasar, suplai, riwayat, detail koin, dan pencarian token onchain berasal dari CoinGecko Pro API. Logo CoinGecko ditampilkan di footer situs sebagai atribusi.
- **Pendapatan pemegang oleh [DefiLlama](https://defillama.com).**
- **Pembacaan onchain dari Solana** mainnet; cap data di Solana devnet.
- Nama dan logo wallet adalah milik pemiliknya masing-masing dan tampil lewat wallet adapter resmi. Huruf: Fraunces, Inter, dan JetBrains Mono dengan SIL Open Font License.
- Ballast independen dan tidak berafiliasi dengan atau didukung oleh CoinGecko, DefiLlama, Solana Foundation, atau protokol mana pun di papan.
- **Bukan nasihat keuangan.** Ballast menggambarkan apa yang terjadi dalam 90 hari terakhir. Ballast tidak meramal harga, dan datanya bisa mengandung kesalahan dari sumber mana pun.
