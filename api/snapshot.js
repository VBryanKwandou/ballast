// Live board: fresh CoinGecko markets + charts and DefiLlama revenue, recomputed with the same engine.
// Static fields (mint, onchain check) come from the published snapshot. Cached at the edge for an hour.
import { UNIVERSE } from "../lib/universe.mjs";
import { cgClient, llamaHoldersRevenue } from "../lib/sources.mjs";
import { buildRow, byNet } from "../lib/compute.mjs";
import { send, origin } from "./_shared.js";

export default async function handler(req, res) {
  try {
    const cg = cgClient(process.env.COINGECKO_API_KEY);
    const base = await fetch(`${origin(req)}/data/snapshot.json`).then((r) => (r.ok ? r.json() : { rows: [] })).catch(() => ({ rows: [] }));
    const markets = await cg.markets(UNIVERSE.map((u) => u.cg));
    const rows = await Promise.all(
      UNIVERSE.map(async (u) => {
        const [chart, revenue] = await Promise.all([cg.chart(u.cg, 500), llamaHoldersRevenue(u.llama)]);
        const old = base.rows.find((r) => r.sym === u.sym) || {};
        return buildRow(u, { mk: markets.find((m) => m.id === u.cg), chart, revenue, mint: old.mint ?? null, onchain: old.onchain ?? null, categories: old.categories ?? [], homepage: old.homepage ?? null });
      }),
    );
    rows.sort(byNet);
    send(res, 200, { generatedAt: new Date().toISOString(), windowDays: 90, live: true, rows }, "public, s-maxage=3600, stale-while-revalidate=86400");
  } catch (e) {
    send(res, 502, { error: String(e?.message || e) });
  }
}
