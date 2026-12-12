import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countryOf } from "../api/locale.js";
import { languageFor } from "../src/i18n/geo.ts";

// The same codes the site ships: two reviewed languages plus every machine translation.
const machine = JSON.parse(readFileSync(new URL("../src/i18n/machine-list.json", import.meta.url), "utf8")).map((m) => m.code);
const codes = ["en", "id", ...machine];
const ALIAS = { zh: "zh-CN", he: "iw", jv: "jw", nb: "no", nn: "no", fil: "tl" };
const match = (tag) => {
  const low = tag.toLowerCase();
  for (const t of [low, low.split("-")[0]]) {
    if (ALIAS[t] && codes.includes(ALIAS[t])) return ALIAS[t];
    const hit = codes.find((c) => c.toLowerCase() === t);
    if (hit) return hit;
  }
  return null;
};

test("countryOf reads only the two-letter geo header", () => {
  assert.equal(countryOf({ "x-vercel-ip-country": "us" }), "US");
  assert.equal(countryOf({ "x-vercel-ip-country": "1.2.3.4" }), null);
  assert.equal(countryOf({}), null);
});

test("a visitor from the US opens in English, whatever the browser says", () => {
  assert.equal(languageFor("US", ["en-US"], match), "en");
  assert.equal(languageFor("US", ["fr-FR"], match), "en");
  assert.equal(languageFor("US", ["es-US"], match), "es");
});

test("visitors elsewhere open in their own language", () => {
  assert.equal(languageFor("FR", ["en-US"], match), "fr");
  assert.equal(languageFor("DE", [], match), "de");
  assert.equal(languageFor("CN", ["zh-CN"], match), "zh-CN");
  assert.equal(languageFor("TW", ["zh-TW"], match), "zh-TW");
  assert.equal(languageFor("SA", ["en"], match), "ar");
  assert.equal(languageFor("AE", ["ar-AE"], match), "ar");
  assert.equal(languageFor("IL", ["he-IL"], match), "iw");
  assert.equal(languageFor("JP", ["ja"], match), "ja");
  assert.equal(languageFor("ID", ["id-ID"], match), "id");
});

test("a browser language spoken in the country wins over the country's first language", () => {
  assert.equal(languageFor("CH", ["fr-CH"], match), "fr");
  assert.equal(languageFor("BE", ["fr-BE"], match), "fr");
  assert.equal(languageFor("CA", ["fr-CA"], match), "fr-CA");
  assert.equal(languageFor("CA", ["en-CA"], match), "en");
});

test("unknown country gives no answer, so the browser language stays", () => {
  assert.equal(languageFor(null, ["fr-FR"], match), null);
  assert.equal(languageFor("XX", ["fr-FR"], match), null);
});
