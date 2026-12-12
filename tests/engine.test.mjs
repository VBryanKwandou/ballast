// Checks the Ballast math on small hand-made series, so every number in the app can be traced to a rule.
import test from "node:test";
import assert from "node:assert/strict";
import { DAY, at, sumBetween, supplyAt, metricsAt, verdict, eatenShare, maxSupplyJump, backtest, splitTest } from "../lib/engine.mjs";

const T = Date.UTC(2026, 11, 1);
const days = (n) => Array.from({ length: n }, (_, i) => T - (n - 1 - i) * DAY);

// Price fixed at $2. Supply grows linearly from s0 to s1 over the last 90 days.
function chartWith(s0, s1, price = 2, n = 200) {
  const ts = days(n);
  const supply = ts.map((t) => {
    const k = Math.min(1, Math.max(0, (t - (T - 90 * DAY)) / (90 * DAY)));
    return s0 + (s1 - s0) * k;
  });
  return { prices: ts.map((t) => [t, price]), market_caps: ts.map((t, i) => [t, supply[i] * price]) };
}
const revenueOf = (perDay, n = 200) => days(n).map((t) => [t, perDay]);
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("at() returns the last value at or before t", () => {
  const s = [[1, "a"], [5, "b"], [9, "c"]];
  assert.equal(at(s, 0), null);
  assert.equal(at(s, 5), "b");
  assert.equal(at(s, 8), "b");
  assert.equal(at(s, 100), "c");
});

test("sumBetween() excludes the start and includes the end", () => {
  close(sumBetween([[1, 1], [2, 2], [3, 3]], 1, 3), 5);
});

test("supplyAt() is market cap divided by price", () => {
  close(supplyAt(chartWith(1000, 1000), T), 1000);
});

test("no new supply: net yield equals headline yield", () => {
  const m = metricsAt(T, revenueOf(10), chartWith(1_000_000, 1_000_000));
  close(m.holderRevenue, 10 * 90 * (365 / 90));
  close(m.dilution, 0);
  close(m.netYield, m.headlineYield);
  close(m.headlineYield, 3650 / 2_000_000);
  assert.equal(verdict(m), "light");
});

test("dilution is new supply times today's price, annualised", () => {
  const m = metricsAt(T, revenueOf(10), chartWith(1_000_000, 1_010_000));
  close(m.dilution, 10_000 * 2 * (365 / 90), 1e-6);
  close(m.net, m.holderRevenue - m.dilution, 1e-6);
  close(m.supplyGrowth, 0.01, 1e-9);
  assert.ok(m.netYield < 0);
  close(eatenShare(m), m.dilution / m.holderRevenue, 1e-12);
});

test("falling supply is not counted as a gain", () => {
  const m = metricsAt(T, revenueOf(10), chartWith(1_000_000, 900_000));
  close(m.dilution, 0);
  close(m.netYield, m.headlineYield);
});

test("verdict thresholds", () => {
  assert.equal(verdict({ netYield: 0.03, headlineYield: 0.05 }), "ballast");
  assert.equal(verdict({ netYield: 0.001, headlineYield: 0.05 }), "light");
  assert.equal(verdict({ netYield: -0.02, headlineYield: 0.01 }), "trap");
  assert.equal(verdict({ netYield: -0.02, headlineYield: 0.009 }), "adrift");
  assert.equal(verdict({ netYield: 0, headlineYield: 0 }), "adrift");
  assert.equal(verdict(null), "unknown");
});

test("revenue history shorter than the window gives no metrics", () => {
  const short = revenueOf(10, 30);
  assert.equal(metricsAt(T, short, chartWith(1000, 1000)), null);
});

test("maxSupplyJump() finds a one-day unlock", () => {
  const c = chartWith(1000, 1000);
  const i = c.prices.length - 10;
  for (let k = i; k < c.market_caps.length; k++) c.market_caps[k][1] *= 1.2;
  const j = maxSupplyJump(c, T);
  close(j.jump, 0.2, 1e-9);
  assert.equal(j.at, new Date(c.prices[i][0]).toISOString().slice(0, 10));
});

test("backtest uses only data up to each start date and ranks by the chosen key", () => {
  // Six tokens: the three with revenue also rise 10% in every later window, the others stay flat.
  const n = 400;
  const assets = Array.from({ length: 6 }, (_, k) => {
    const ts = days(n);
    const growth = k < 3 ? 1.1 : 1;
    const prices = ts.map((t, i) => [t, Math.pow(growth, i / 30)]);
    return { sym: "T" + k, revenue: revenueOf(k < 3 ? 100 : 0, n), chart: { prices, market_caps: prices.map(([t, p]) => [t, p * 1000]) } };
  });
  const r = backtest(assets, { start: T - 250 * DAY, end: T, stepDays: 30, holdDays: 30 });
  assert.ok(r.summary.periods > 0);
  for (const p of r.periods) {
    assert.deepEqual(p.top.sort(), ["T0", "T1"]);
    assert.ok(p.topRet > p.bottomRet);
  }
  const s = splitTest(assets, { start: T - 250 * DAY, end: T, stepDays: 90, holdDays: 90 });
  assert.equal(s.overlapping, false);
  assert.ok(s.summary.meanDiff > 0);
});

test("burned buybacks are added back into new supply, so a burn is not counted twice", () => {
  // 1,000,000 tokens at $2. Holder revenue $10/day, all of it buys tokens that are burned.
  // Minting adds 10,000 tokens and burns remove 450 over 90 days: net change +9,550.
  const burnedTokens = (10 * 90) / 2;
  const chart = chartWith(1_000_000, 1_000_000 + 10_000 - burnedTokens);
  const k = 365 / 90;
  const counted = metricsAt(T, revenueOf(10), chart, 90, 1);
  close(counted.burned, 10 * 90 * k, 1e-6);
  close(counted.dilution, 10_000 * 2 * k, 1e-6); // everything minted
  close(counted.net, 10 * 90 * k - 10_000 * 2 * k, 1e-6);
  const naive = metricsAt(T, revenueOf(10), chart, 90, 0);
  assert.ok(naive.net > counted.net); // without the add-back the burn flatters the token
});

test("a supply drop that burns do not explain is not counted as a gain", () => {
  const m = metricsAt(T, revenueOf(10), chartWith(1_000_000, 500_000), 90, 1);
  close(m.dilution, 0);
  close(m.net, m.holderRevenue);
});
