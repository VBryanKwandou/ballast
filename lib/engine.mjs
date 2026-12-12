// Ballast engine: pure functions, no network. Shared by the build script, the API and the tests.
export const DAY = 86_400_000;
export const WINDOW_DAYS = 90;

/** Last value at or before t in a sorted [[ms, v], ...] series. */
export function at(series, t) {
  let lo = 0, hi = series.length - 1, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid][0] <= t) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return best < 0 ? null : series[best][1];
}

/** Sum of values with t0 < time <= t1. */
export function sumBetween(series, t0, t1) {
  let s = 0;
  for (const [t, v] of series) if (t > t0 && t <= t1) s += v;
  return s;
}

/** Circulating supply implied by CoinGecko's market cap and price at time t. */
export function supplyAt(chart, t) {
  const p = at(chart.prices, t), m = at(chart.market_caps, t);
  return p && m ? m / p : null;
}

/**
 * Core metric. Holder revenue (buybacks, burns, revenue share) annualised from the trailing window,
 * minus the gross new supply over the same window valued at today's price (dilution).
 * Gross new supply = net change in circulating supply + tokens burned out of holder revenue
 * (`burnShare` of it). Without the add-back a burn would count twice: once as payout, once as lower supply.
 * A drop in supply that the burns do not explain is not counted as a gain.
 */
export function metricsAt(t, revenue, chart, windowDays = WINDOW_DAYS, burnShare = 0) {
  const t0 = t - windowDays * DAY;
  const price = at(chart.prices, t), mcap = at(chart.market_caps, t);
  const s1 = supplyAt(chart, t), s0 = supplyAt(chart, t0);
  if (!price || !mcap || !s1 || !s0) return null;
  if (!revenue.length || revenue[0][0] > t0 + DAY) return null; // revenue history must cover the window
  const k = 365 / windowDays;
  const holderRevenue = sumBetween(revenue, t0, t) * k;
  const netChange = (s1 - s0) * price * k;
  const burned = burnShare * holderRevenue;
  const dilution = Math.max(0, netChange + burned);
  const net = holderRevenue - dilution;
  return {
    price, mcap,
    supplyNow: s1, supplyThen: s0, supplyGrowth: s0 ? s1 / s0 - 1 : 0,
    holderRevenue, burned, dilution, net,
    headlineYield: holderRevenue / mcap,
    netYield: net / mcap,
    headlinePE: holderRevenue > 0 ? mcap / holderRevenue : null,
    ballastPE: net > 0 ? mcap / net : null,
  };
}

/** Four plain verdicts. */
export function verdict(m) {
  if (!m) return "unknown";
  if (m.netYield >= 0.03) return "ballast";
  if (m.netYield > 0) return "light";
  if (m.headlineYield >= 0.01) return "trap";
  return "adrift";
}

/** Share of holder revenue that new supply eats (can exceed 1). */
export function eatenShare(m) {
  return m && m.holderRevenue > 0 ? m.dilution / m.holderRevenue : null;
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };

/**
 * Walk-forward backtest. Every `stepDays`, rank tokens by a yield using only data up to that day,
 * hold the top third and the bottom third (equal weight) for `holdDays`, record forward returns.
 */
export function backtest(assets, { start, end, stepDays = 30, holdDays = 30, key = "netYield" } = {}) {
  const periods = [];
  for (let t = start; t + holdDays * DAY <= end; t += stepDays * DAY) {
    const rows = [];
    for (const a of assets) {
      const m = metricsAt(t, a.revenue, a.chart, WINDOW_DAYS, a.burn || 0);
      const p1 = at(a.chart.prices, t + holdDays * DAY);
      if (!m || !p1) continue;
      rows.push({ sym: a.sym, score: m[key], ret: p1 / m.price - 1 });
    }
    if (rows.length < 6) continue;
    rows.sort((x, y) => y.score - x.score);
    const n = Math.floor(rows.length / 3);
    const top = rows.slice(0, n), bottom = rows.slice(-n);
    periods.push({
      date: new Date(t).toISOString().slice(0, 10), n: rows.length,
      top: top.map((r) => r.sym), bottom: bottom.map((r) => r.sym),
      topRet: mean(top.map((r) => r.ret)), bottomRet: mean(bottom.map((r) => r.ret)), allRet: mean(rows.map((r) => r.ret)),
    });
  }
  const spreads = periods.map((p) => p.topRet - p.bottomRet);
  const grow = (k) => periods.reduce((g, p) => g * (1 + p[k]), 1);
  const s = sd(spreads);
  return {
    key, stepDays, holdDays, periods,
    summary: {
      periods: periods.length,
      meanSpread: mean(spreads),
      tStat: s > 0 ? mean(spreads) / (s / Math.sqrt(spreads.length)) : 0,
      hitRate: spreads.filter((x) => x > 0).length / (spreads.length || 1),
      growthTop: grow("topRet"), growthBottom: grow("bottomRet"), growthAll: grow("allRet"),
    },
  };
}

/**
 * Split test: each period, tokens with positive net yield vs tokens with zero or negative net yield,
 * equal-weight forward return over `holdDays`. When stepDays < holdDays the windows overlap and the
 * t-statistic is overstated; the report says so.
 */
export function splitTest(assets, { start, end, stepDays = 30, holdDays = 90 } = {}) {
  const periods = [];
  for (let t = start; t + holdDays * DAY <= end; t += stepDays * DAY) {
    const pos = [], neg = [];
    for (const a of assets) {
      const m = metricsAt(t, a.revenue, a.chart, WINDOW_DAYS, a.burn || 0);
      const p1 = at(a.chart.prices, t + holdDays * DAY);
      if (!m || !p1) continue;
      (m.netYield > 0 ? pos : neg).push({ sym: a.sym, ret: p1 / m.price - 1 });
    }
    if (!pos.length || !neg.length) continue;
    periods.push({ date: new Date(t).toISOString().slice(0, 10), pos: pos.map((r) => r.sym), neg: neg.map((r) => r.sym), posRet: mean(pos.map((r) => r.ret)), negRet: mean(neg.map((r) => r.ret)) });
  }
  const d = periods.map((p) => p.posRet - p.negRet);
  const s = sd(d);
  return {
    stepDays, holdDays, overlapping: stepDays < holdDays, periods,
    summary: { periods: periods.length, posMean: mean(periods.map((p) => p.posRet)), negMean: mean(periods.map((p) => p.negRet)), meanDiff: mean(d), tStat: s > 0 ? mean(d) / (s / Math.sqrt(d.length)) : 0, hitRate: d.filter((x) => x > 0).length / (d.length || 1) },
  };
}

/** Largest one-day jump in implied circulating supply inside the window (unlock or data reclassification). */
export function maxSupplyJump(chart, t, windowDays = WINDOW_DAYS) {
  let best = 0, when = null, prev = null;
  for (let i = 0; i < chart.prices.length; i++) {
    const ts = chart.prices[i][0];
    if (ts <= t - windowDays * DAY || ts > t) continue;
    const s = supplyAt(chart, ts);
    if (prev && s && s / prev - 1 > best) { best = s / prev - 1; when = ts; }
    prev = s;
  }
  return { jump: best, at: when ? new Date(when).toISOString().slice(0, 10) : null };
}
