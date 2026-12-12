// Any Solana mint: CoinGecko onchain lookup -> coin id -> market data + history -> DefiLlama holder revenue -> same math.
import { cgClient, llamaHoldersRevenue, solanaMint } from "../lib/sources.mjs";
import { metricsAt, verdict, DAY, WINDOW_DAYS } from "../lib/engine.mjs";
import { UNIVERSE } from "../lib/universe.mjs";
import { send, query, origin, isAddress } from "./_shared.js";

const CG = "https://pro-api.coingecko.com/api/v3";

export default async function handler(req, res) {
  const { mint } = query(req);
  if (!isAddress(mint)) return send(res, 400, { error: "invalid mint" });
  try {
    const key = process.env.COINGECKO_API_KEY;
    const tok = await fetch(`${CG}/onchain/networks/solana/tokens/${mint}`, { headers: { "x-cg-pro-api-key": key } }).then((r) => (r.ok ? r.json() : null));
    const a = tok?.data?.attributes;
    const onchain = await solanaMint(mint, process.env.SOLANA_RPC_URL).catch(() => null);
    const oc = onchain ? { mintAuthority: onchain.mintAuthority, supply: onchain.supply } : null;
    if (!a) return send(res, 200, { found: false, onchain: oc }, "public, s-maxage=600");
    const id = a.coingecko_coin_id;
    if (!id) return send(res, 200, { found: false, name: a.name, symbol: a.symbol, onchain: oc }, "public, s-maxage=600");
    const cg = cgClient(key);
    const map = await fetch(`${origin(req)}/data/llama-map.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const slug = map[id] || null;
    const now = Date.now();
    const [mk, chart, revenue] = await Promise.all([
      cg.markets([id]).then((x) => x[0] || {}),
      cg.chart(id, 200),
      slug ? llamaHoldersRevenue(slug) : Promise.resolve([[now - 400 * DAY, 0]]),
    ]);
    const burn = UNIVERSE.find((u) => u.cg === id)?.burn || 0;
    const m = metricsAt(now, revenue, chart, WINDOW_DAYS, burn);
    send(res, 200, { found: true, name: mk.name || a.name, symbol: (mk.symbol || a.symbol || "").toUpperCase(), image: mk.image || a.image_url || null, cg: id, llama: slug, burn, mcap: mk.market_cap ?? null, metrics: m, verdict: verdict(m), onchain: oc }, "public, s-maxage=900");
  } catch (e) {
    send(res, 502, { error: String(e?.message || e) });
  }
}
