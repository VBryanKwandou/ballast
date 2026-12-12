// Pulls CoinGecko + DefiLlama + Solana mainnet, writes public/data/snapshot.json and backtest.json.
// usage: node scripts/build-data.mjs   (reads COINGECKO_API_KEY from .env or the environment)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { UNIVERSE } from "../lib/universe.mjs";
import { cgClient, llamaHoldersRevenue, solanaMint } from "../lib/sources.mjs";
import { DAY, backtest, splitTest } from "../lib/engine.mjs";
import { buildRow, byNet } from "../lib/compute.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
for (const line of (fs.existsSync(path.join(ROOT, ".env")) ? fs.readFileSync(path.join(ROOT, ".env"), "utf8") : "").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const cg = cgClient(process.env.COINGECKO_API_KEY);
const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const CACHE = path.join(ROOT, ".cache");
fs.mkdirSync(CACHE, { recursive: true });
const OUT = path.join(ROOT, "public", "data");
fs.mkdirSync(OUT, { recursive: true });

let calls = 0;
const markets = await cg.markets(UNIVERSE.map((u) => u.cg)); calls++;
const assets = [];
for (const u of UNIVERSE) {
  const mk = markets.find((m) => m.id === u.cg);
  const chart = await cg.chart(u.cg, 730); calls++;
  const coin = await cg.coin(u.cg); calls++;
  const revenue = await llamaHoldersRevenue(u.llama);
  const mint = coin.detail_platforms?.solana?.contract_address || coin.platforms?.solana || null;
  let onchain = null;
  if (mint) { try { onchain = await solanaMint(mint, RPC); } catch (e) { onchain = { error: String(e.message || e) }; } }
  fs.writeFileSync(path.join(CACHE, `${u.sym}.json`), JSON.stringify({ chart, revenue }));
  assets.push({ ...u, mk, chart, revenue, mint, onchain, categories: coin.categories || [], homepage: coin.links?.homepage?.[0] || null });
  process.stdout.write(`${u.sym} `);
}
console.log(`\nCoinGecko calls: ${calls}`);

const now = Date.now();
const rows = assets.map((a) => buildRow(a, { mk: a.mk, chart: a.chart, revenue: a.revenue, mint: a.mint, onchain: a.onchain, categories: a.categories, homepage: a.homepage }, now));
rows.sort(byNet);
const snapshot = { generatedAt: new Date(now).toISOString(), windowDays: 90, sources: { coingecko: "pro-api.coingecko.com/api/v3", defillama: "api.llama.fi (dailyHoldersRevenue)", solana: "mainnet getAccountInfo" }, rows };
const body = JSON.stringify(snapshot);
snapshot.sha256 = crypto.createHash("sha256").update(body).digest("hex");
fs.writeFileSync(path.join(OUT, "snapshot.json"), JSON.stringify(snapshot));

// backtest: start once at least six assets have a full 90-day window
const starts = assets.map((a) => (a.revenue[0]?.[0] ?? Infinity) + 91 * DAY).sort((x, y) => x - y);
const start = Math.max(starts[5], now - 700 * DAY + 91 * DAY);
const bt = {
  generatedAt: snapshot.generatedAt,
  net: backtest(assets, { start, end: now, key: "netYield" }),
  headline: backtest(assets, { start, end: now, key: "headlineYield" }),
  split90: splitTest(assets, { start, end: now, stepDays: 30, holdDays: 90 }),
  split90Clean: splitTest(assets, { start, end: now, stepDays: 90, holdDays: 90 }),
  split30: splitTest(assets, { start, end: now, stepDays: 30, holdDays: 30 }),
};
fs.writeFileSync(path.join(OUT, "backtest.json"), JSON.stringify(bt));

// gecko_id -> DefiLlama slug for every Solana protocol that pays holders (used by /api/check)
const ov = await (await fetch("https://api.llama.fi/overview/fees/solana?dataType=dailyHoldersRevenue&excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true")).json();
const keys = [...new Set(ov.protocols.filter((p) => (p.total1y || 0) > 0).map((p) => (p.parentProtocol ? p.parentProtocol.replace("parent#", "") : p.slug)))];
const llamaMap = {};
for (const k of keys) {
  try {
    const j = await (await fetch(`https://api.llama.fi/summary/fees/${k}?dataType=dailyHoldersRevenue&excludeTotalDataChart=true`)).json();
    if (j.gecko_id) llamaMap[j.gecko_id] = k;
  } catch { /* skip */ }
}
for (const u of UNIVERSE) llamaMap[u.cg] = u.llama;
fs.writeFileSync(path.join(OUT, "llama-map.json"), JSON.stringify(llamaMap));
console.log(`llama map: ${Object.keys(llamaMap).length} coins`);

console.table(rows.map((r) => ({ sym: r.sym, mcapM: Math.round((r.mcap || 0) / 1e6), revM: +((r.metrics?.holderRevenue || 0) / 1e6).toFixed(1), dilM: +((r.metrics?.dilution || 0) / 1e6).toFixed(1), head: +((r.metrics?.headlineYield || 0) * 100).toFixed(2), net: +((r.metrics?.netYield || 0) * 100).toFixed(2), v: r.verdict, mintAuth: r.onchain?.mintAuthority ? "yes" : r.onchain ? "no" : "?", gap: r.onchain?.supplyGapVsCoinGecko?.toFixed?.(3) })));
for (const k of ["net", "headline", "split90", "split90Clean", "split30"]) console.log(k, JSON.stringify(bt[k].summary));
