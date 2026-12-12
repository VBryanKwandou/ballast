import { createContext, useContext } from "react";
import en, { type Dict } from "./en";
import id from "./id";
import machineList from "./machine-list.json";
import { languageFor } from "./geo";

// Two languages are written and checked by hand. Everything else is machine-translated at build
// time (scripts/translate.mjs) into public/i18n/<code>.json and loaded only when picked.
export type Lang = string;
export type { Dict };
export const REVIEWED: Lang[] = ["en", "id"];
export const LANGS = REVIEWED;
export const DICTS: Record<string, Dict> = { en, id };
export const MACHINE: { code: string; name: string }[] = machineList;
export const LANG_COUNT = REVIEWED.length + MACHINE.length;
const KEY = "ballast.lang";

const RTL = new Set(["ar", "fa", "iw", "he", "ur", "ps", "sd", "ug", "yi", "dv", "ckb", "bal", "ks", "fa-AF"]);
export const isRTL = (code: string) => RTL.has(code) || RTL.has(code.split("-")[0]);
export const isMachine = (code: string) => !DICTS[code];
const known = (v: string | null | undefined): v is Lang => !!v && (!!DICTS[v] || MACHINE.some((m) => m.code === v));

// Browser tags whose code differs from the translation file name.
const ALIAS: Record<string, string> = { zh: "zh-CN", "zh-hk": "zh-TW", "zh-mo": "zh-TW", "zh-hant": "zh-TW", "zh-hans": "zh-CN", he: "iw", jv: "jw", nb: "no", nn: "no", fil: "tl" };

/** Match one browser tag ("fr-CA", "pt-BR", "zh-Hant-TW") to a language we ship. */
export function matchTag(tag: string): Lang | null {
  const lower = tag.trim().toLowerCase();
  if (!lower) return null;
  const parts = lower.split("-");
  const tries = [lower, parts.slice(0, 2).join("-"), parts[0]];
  for (const t of tries) {
    const a = ALIAS[t];
    if (a && known(a)) return a;
    const exact = Object.keys(DICTS).find((c) => c === t) ?? MACHINE.find((m) => m.code.toLowerCase() === t)?.code;
    if (exact) return exact;
  }
  return null;
}

/** The visitor's own language, read from the browser's language list; English when nothing matches. */
export function browserLang(): Lang {
  try {
    const list = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const tag of list) {
      const m = tag && matchTag(tag);
      if (m) return m;
    }
  } catch {
    /* no navigator */
  }
  return "en";
}

/** True when the visitor chose a language: ?lang= in the URL or a pick saved from the menu. */
export function hasChoice(): boolean {
  try {
    return known(new URLSearchParams(window.location.search).get("lang")) || known(localStorage.getItem(KEY));
  } catch {
    return false;
  }
}

/**
 * The language for the visitor's country (from /api/locale, which reads Vercel's geo header), with a
 * browser language spoken in that country preferred. Null when the country is unknown, for example
 * on a local dev server, so the browser language from initialLang() stays.
 */
export async function geoLang(): Promise<Lang | null> {
  try {
    const r = await fetch("/api/locale", { cache: "no-store" });
    if (!r.ok) return null;
    const { country } = (await r.json()) as { country: string | null };
    const list = navigator.languages?.length ? navigator.languages : [navigator.language];
    return languageFor(country, list, matchTag);
  } catch {
    return null;
  }
}

/** ?lang= wins, then a choice the visitor made in the picker, then the browser's language, then English. */
export function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (known(q)) {
      localStorage.setItem(KEY, q);
      return q;
    }
    const s = localStorage.getItem(KEY);
    if (known(s)) return s;
  } catch {
    /* storage blocked: fall through */
  }
  return browserLang();
}

export function persistLang(l: Lang, save = true) {
  try {
    if (save) localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.set("lang", l);
    window.history.replaceState(null, "", url.toString());
  }
  document.documentElement.lang = DICTS[l]?.meta.htmlLang ?? l;
  document.documentElement.dir = isRTL(l) ? "rtl" : "ltr";
}

/** Intl locale for dates and numbers; unknown tags fall back to English. */
const BASE_LOCALE: Record<string, string> = { en: "en-US", id: "id-ID", es: "es-ES", zh: "zh-CN", iw: "he", jw: "jv" };
export function localeOf(l: Lang): string {
  const tag = BASE_LOCALE[l] ?? l;
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([tag]).length ? tag : "en-US";
  } catch {
    return "en-US";
  }
}

/** Language name in its own language ("Français"), falling back to the English name. */
export function nativeName(code: string, fallback: string): string {
  if (DICTS[code]) return DICTS[code].meta.langName;
  try {
    const tag = BASE_LOCALE[code] ?? code;
    const n = new Intl.DisplayNames([tag], { type: "language" }).of(tag);
    if (n && n.toLowerCase() !== tag.toLowerCase()) return n.charAt(0).toLocaleUpperCase(tag) + n.slice(1);
  } catch {
    /* unsupported tag */
  }
  return fallback;
}

const cache = new Map<string, Dict>();
const fill = (tpl: string, args: unknown[]) => tpl.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? ""));

type Flat = { code: string; name: string; t: Record<string, string> };
function fromFlat(j: Flat): Dict {
  const t = j.t;
  const walk = (src: Record<string, unknown>, pre: string): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) {
      const key = pre ? `${pre}.${k}` : k;
      if (key === "meta") {
        out[k] = { langName: nativeName(j.code, j.name), short: j.code.split("-")[0].toUpperCase().slice(0, 3), htmlLang: j.code };
      } else if (typeof v === "string") {
        out[k] = t[key] ?? v;
      } else if (typeof v === "function") {
        const tpl = t[key];
        out[k] = tpl ? (...a: unknown[]) => fill(tpl, a) : v;
      } else if (v && typeof v === "object") {
        out[k] = walk(v as Record<string, unknown>, key);
      } else {
        out[k] = v;
      }
    }
    return out;
  };
  return walk(en as unknown as Record<string, unknown>, "") as unknown as Dict;
}

/** The dictionary for a language: bundled for the reviewed two, fetched once for the rest. */
export async function loadDict(code: Lang): Promise<Dict> {
  if (DICTS[code]) return DICTS[code];
  const hit = cache.get(code);
  if (hit) return hit;
  const r = await fetch(`./i18n/${encodeURIComponent(code)}.json`);
  if (!r.ok) throw new Error(`no translation for ${code}`);
  const d = fromFlat((await r.json()) as Flat);
  cache.set(code, d);
  return d;
}

export const I18nCtx = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void; loading: Lang | null }>({
  lang: "en",
  t: en,
  setLang: () => {},
  loading: null,
});
export const useI18n = () => useContext(I18nCtx);
