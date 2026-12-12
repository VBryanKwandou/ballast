// Data fetchers. CoinGecko is the core source (price, market cap, FDV, supply, history, mint address).
// DefiLlama supplies the revenue that reaches token holders. Solana RPC confirms supply onchain.
const CG = "https://pro-api.coingecko.com/api/v3";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, init = {}, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, init);
      if (r.ok) return await r.json();
      last = new Error(`${r.status} ${url.replace(/x_cg_pro_api_key=[^&]+/, "")}`);
      if (r.status !== 429 && r.status < 500) throw last;
    } catch (e) {
      last = e;
    }
    await sleep(600 * (i + 1) ** 2);
  }
  throw last;
}

export function cgClient(key) {
  if (!key) throw new Error("COINGECKO_API_KEY missing");
  const h = { headers: { "x-cg-pro-api-key": key, accept: "application/json" } };
  return {
    markets: (ids) => getJSON(`${CG}/coins/markets?vs_currency=usd&ids=${ids.join(",")}&per_page=250&price_change_percentage=24h,30d,1y`, h),
    chart: (id, days = 730) => getJSON(`${CG}/coins/${id}/market_chart?vs_currency=usd&days=${days}&interval=daily`, h),
    coin: (id) => getJSON(`${CG}/coins/${id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`, h),
  };
}

/** Daily holders revenue: [[unixSeconds, usd], ...] */
export async function llamaHoldersRevenue(slug) {
  const j = await getJSON(`https://api.llama.fi/summary/fees/${slug}?dataType=dailyHoldersRevenue`);
  return (j.totalDataChart || []).map(([t, v]) => [t * 1000, +v || 0]);
}

/** Mint supply and authorities straight from Solana mainnet. */
export async function solanaMint(mint, rpc = "https://api.mainnet-beta.solana.com") {
  const body = { jsonrpc: "2.0", id: 1, method: "getAccountInfo", params: [mint, { encoding: "jsonParsed", commitment: "confirmed" }] };
  const j = await getJSON(rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const info = j?.result?.value?.data?.parsed?.info;
  if (!info) return null;
  const supply = Number(info.supply) / 10 ** info.decimals;
  return { supply, decimals: info.decimals, mintAuthority: info.mintAuthority || null, freezeAuthority: info.freezeAuthority || null, owner: j.result.value.owner, slot: j.result.context?.slot };
}
