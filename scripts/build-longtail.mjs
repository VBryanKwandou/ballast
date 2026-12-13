// Second tier: Solana tokens outside the 16-row board that CoinGecko has 90 days of market cap history for.
// Only the new-supply half of the metric is computed. Holder revenue is marked "no data" unless DefiLlama
// tracks the protocol; it is never filled with zero or with another vendor's number.
import { readFileSync, writeFileSync } from "node:fs";
import { cgClient, getJSON } from "../lib/sources.mjs";
import { supplyAt, maxSupplyJump, DAY, WINDOW_DAYS } from "../lib/engine.mjs";
import { UNIVERSE } from "../lib/universe.mjs";

for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const key = process.env.COINGECKO_API_KEY;
const cg = cgClient(key);
const h = { headers: { "x-cg-pro-api-key": key, accept: "application/json" } };
const llama = JSON.parse(readFileSync(new URL("../public/data/llama-map.json", import.meta.url), "utf8"));
const skip = new Set(UNIVERSE.map((u) => u.cg));
// stablecoins, wrapped and staked SOL, and bridged majors are not protocol tokens
// also tokenized stocks, funds, vaults and fiat tokens: their supply grows when assets are deposited, not by dilution
const notProtocol = (c) => /usd|staked|wrapped|bridged|\bsol\b|liquid staking|eur|gold|btc|eth|xstock|tokeni[sz]ed|fund|vault|liquidity provider|chf|brazilian|infinity|securiti[sz]e|reinsurance|hastra|circle/i.test(`${c.name} ${c.symbol}`) || (c.current_price > 0.97 && c.current_price < 1.03);

const list = await getJSON(`https://pro-api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=1`, h);
const cands = list.filter((c) => !skip.has(c.id) && !notProtocol(c) && c.market_cap > 5e6).slice(0, 90);
const now = Date.now(), k = 365 / WINDOW_DAYS;
const rows = [];
for (const c of cands) {
  if (rows.length >= 40) break;
  try {
    const info = await cg.coin(c.id);
    if (info.asset_platform_id !== "solana" || !info.platforms?.solana) continue; // Solana-native mints only
    const chart = await cg.chart(c.id, 100);
    const s1 = supplyAt(chart, now), s0 = supplyAt(chart, now - WINDOW_DAYS * DAY);
    if (!s1 || !s0 || chart.prices[0][0] > now - (WINDOW_DAYS - 1) * DAY) continue; // needs the full 90 days
    const price = chart.prices.at(-1)[1], mcap = chart.market_caps.at(-1)[1];
    const newSupply = Math.max(0, (s1 - s0) * price * k);
    const j = maxSupplyJump(chart, now);
    rows.push({
      cg: c.id, sym: c.symbol.toUpperCase(), name: c.name, image: c.image, mcap,
      supplyGrowth: s1 / s0 - 1, newSupply, dilutionYield: newSupply / mcap,
      mint: info.platforms.solana, jump: j.jump > 0.05 ? j : null, llama: llama[c.id] || null,
    });
  } catch (e) { console.warn(c.id, e.message); }
}
rows.sort((a, b) => b.dilutionYield - a.dilutionYield);
writeFileSync(new URL("../public/data/longtail.json", import.meta.url), JSON.stringify({ generatedAt: new Date().toISOString(), rows }, null, 0));
console.log(rows.length, "rows;", rows.slice(0, 5).map((r) => `${r.sym} ${(r.dilutionYield * 100).toFixed(1)}%`).join(", "));
