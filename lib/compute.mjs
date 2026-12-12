// Turns raw source data for one token into a board row. Used by the build script and the live API.
import { DAY, WINDOW_DAYS, metricsAt, verdict, eatenShare, maxSupplyJump } from "./engine.mjs";

export function buildRow(u, { mk = {}, chart, revenue, mint = null, onchain = null, categories = [], homepage = null }, now = Date.now()) {
  const burn = u.burn || 0;
  const m = metricsAt(now, revenue, chart, WINDOW_DAYS, burn);
  const today = Math.floor(now / DAY) * DAY;
  const history = [];
  for (let i = 12; i >= 0; i--) {
    const t = today - i * 30 * DAY;
    const h = metricsAt(t, revenue, chart, WINDOW_DAYS, burn);
    if (h) history.push({ t, price: h.price, mcap: h.mcap, holderRevenue: h.holderRevenue, dilution: h.dilution, netYield: h.netYield, headlineYield: h.headlineYield });
  }
  const cgTotal = mk.total_supply ?? null;
  const supplyGap = onchain?.supply && cgTotal ? onchain.supply / cgTotal - 1 : null;
  return {
    sym: u.sym, name: u.name, cg: u.cg, llama: u.llama, burn, image: mk.image || null,
    price: mk.current_price ?? m?.price ?? null, mcap: mk.market_cap ?? m?.mcap ?? null, fdv: mk.fully_diluted_valuation ?? null,
    circulating: mk.circulating_supply ?? null, totalSupply: cgTotal, maxSupply: mk.max_supply ?? null,
    change30d: mk.price_change_percentage_30d_in_currency ?? null, change1y: mk.price_change_percentage_1y_in_currency ?? null,
    overhang: mk.fully_diluted_valuation && mk.market_cap ? mk.fully_diluted_valuation / mk.market_cap - 1 : null,
    metrics: m, verdict: verdict(m), eaten: eatenShare(m), supplyJump: maxSupplyJump(chart, now), history,
    mint,
    onchain: onchain && !onchain.error ? { supply: onchain.supply, mintAuthority: onchain.mintAuthority, freezeAuthority: onchain.freezeAuthority, program: onchain.owner ?? onchain.program, slot: onchain.slot, supplyGapVsCoinGecko: supplyGap } : null,
    categories: categories.slice(0, 4), homepage,
  };
}

export const byNet = (x, y) => (y.metrics?.netYield ?? -9) - (x.metrics?.netYield ?? -9);
