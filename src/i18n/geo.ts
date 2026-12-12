// Country -> languages spoken there, most common first. Used only to pick the starting language;
// a language picked in the menu (or set with ?lang=) always wins and is the only choice saved.
// Codes follow BCP 47; matchTag() maps them onto the file names we ship (he -> iw, jv -> jw, ...).
const C: Record<string, string> = {
  AD: 'ca', AE: 'ar', AF: 'ps fa', AL: 'sq', AM: 'hy', AO: 'pt', AR: 'es', AT: 'de', AU: 'en', AZ: 'az',
  BA: 'bs', BD: 'bn', BE: 'nl fr de', BF: 'fr', BG: 'bg', BH: 'ar', BI: 'rn fr', BJ: 'fr', BN: 'ms', BO: 'es qu ay',
  BR: 'pt', BT: 'en', BW: 'en', BY: 'be ru', BZ: 'en es', CA: 'en fr', CD: 'fr ln', CF: 'fr sg', CG: 'fr ln', CH: 'de fr it',
  CI: 'fr', CL: 'es', CM: 'fr en', CN: 'zh-CN', CO: 'es', CR: 'es', CU: 'es', CV: 'pt', CY: 'el tr', CZ: 'cs',
  DE: 'de', DJ: 'fr ar so', DK: 'da', DO: 'es', DZ: 'ar fr', EC: 'es qu', EE: 'et', EG: 'ar', ER: 'ti ar', ES: 'es ca eu gl',
  ET: 'am om ti', FI: 'fi sv', FJ: 'en fj', FO: 'fo', FR: 'fr', GA: 'fr', GB: 'en cy gd', GE: 'ka', GH: 'en ak ee', GL: 'kl',
  GM: 'en', GN: 'fr', GQ: 'es', GR: 'el', GT: 'es', GW: 'pt', HK: 'zh-TW en', HN: 'es', HR: 'hr', HT: 'ht fr',
  HU: 'hu', ID: 'id jv su', IE: 'en ga', IL: 'he ar', IN: 'hi en bn te mr ta ur gu kn ml or pa as', IQ: 'ar ckb', IR: 'fa', IS: 'is', IT: 'it', JM: 'en',
  JO: 'ar', JP: 'ja', KE: 'en sw', KG: 'ky ru', KH: 'km', KP: 'ko', KR: 'ko', KW: 'ar', KZ: 'kk ru', LA: 'lo',
  LB: 'ar fr', LI: 'de', LK: 'si ta', LR: 'en', LS: 'st en', LT: 'lt', LU: 'lb fr de', LV: 'lv', LY: 'ar', MA: 'ar fr',
  MC: 'fr', MD: 'ro', ME: 'sr', MG: 'mg fr', MK: 'mk', ML: 'fr bm', MM: 'my', MN: 'mn', MO: 'zh-TW pt', MR: 'ar',
  MT: 'mt en', MU: 'mfe en fr', MV: 'dv', MW: 'en ny', MX: 'es', MY: 'ms en', MZ: 'pt', NA: 'en af', NE: 'fr ha', NG: 'en ha yo ig',
  NI: 'es', NL: 'nl', NO: 'no', NP: 'ne', NZ: 'en mi', OM: 'ar', PA: 'es', PE: 'es qu', PG: 'en tpi', PH: 'en tl ceb',
  PK: 'ur en pa', PL: 'pl', PR: 'es en', PS: 'ar', PT: 'pt-PT pt', PY: 'es gn', QA: 'ar', RO: 'ro', RS: 'sr', RU: 'ru',
  RW: 'rw en fr', SA: 'ar', SD: 'ar en', SE: 'sv', SG: 'en zh-CN ms ta', SI: 'sl', SK: 'sk', SL: 'en kri', SN: 'fr wo', SO: 'so ar',
  SR: 'nl', SS: 'en', SV: 'es', SY: 'ar', SZ: 'en', TD: 'fr ar', TG: 'fr ee', TH: 'th', TJ: 'tg ru', TL: 'tet pt',
  TM: 'tk', TN: 'ar fr', TO: 'to en', TR: 'tr', TT: 'en', TW: 'zh-TW', TZ: 'sw en', UA: 'uk', UG: 'en sw lg', US: 'en es',
  UY: 'es', UZ: 'uz', VA: 'it', VE: 'es', VN: 'vi', WS: 'sm en', YE: 'ar', ZA: 'en af zu xh', ZM: 'en', ZW: 'en sn',
}

/**
 * Language for a visitor from `country`. A browser language that is spoken in that country wins
 * (a Swiss visitor with a French browser gets French); otherwise the country's main language.
 * `match` turns a tag into a shipped language code, or null if we do not ship it.
 */
export function languageFor(country: string | null, browser: readonly string[], match: (tag: string) => string | null): string | null {
  if (!country) return null;
  const spoken = (C[country.toUpperCase()] || "")
    .split(" ")
    .map((c) => match(c))
    .filter((c): c is string => !!c);
  if (!spoken.length) return null;
  const base = (c: string) => c.split("-")[0].toLowerCase();
  for (const b of browser) {
    const m = match(b);
    // Same language, or a regional variant of it we ship (fr-CA in Canada, pt-PT in Portugal).
    if (m && spoken.some((s) => s === m || base(s) === base(m))) return m;
  }
  return spoken[0];
}
