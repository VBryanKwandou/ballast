export type Verdict = "ballast" | "light" | "trap" | "adrift" | "unknown";
export type Metrics = {
  price: number; mcap: number; supplyNow: number; supplyThen: number; supplyGrowth: number;
  holderRevenue: number; burned?: number; dilution: number; net: number; headlineYield: number; netYield: number;
  headlinePE: number | null; ballastPE: number | null;
};
export type HistoryPoint = { t: number; price: number; mcap: number; holderRevenue: number; dilution: number; netYield: number; headlineYield: number };
export type Row = {
  sym: string; name: string; cg: string; llama: string; burn?: number; image: string | null;
  price: number | null; mcap: number | null; fdv: number | null; circulating: number | null; totalSupply: number | null; maxSupply: number | null;
  change30d: number | null; change1y: number | null; overhang: number | null;
  metrics: Metrics | null; verdict: Verdict; eaten: number | null; supplyJump: { jump: number; at: string | null };
  history: HistoryPoint[]; mint: string | null;
  onchain: { supply: number; mintAuthority: string | null; freezeAuthority: string | null; program: string; slot: number; supplyGapVsCoinGecko: number | null } | null;
  categories: string[]; homepage: string | null;
};
export type Snapshot = { generatedAt: string; windowDays: number; rows: Row[]; sha256?: string; live?: boolean };
export type Split = { stepDays: number; holdDays: number; overlapping: boolean; periods: { date: string; pos: string[]; neg: string[]; posRet: number; negRet: number }[]; summary: { periods: number; posMean: number; negMean: number; meanDiff: number; tStat: number; hitRate: number } };
export type Tercile = { summary: { periods: number; meanSpread: number; tStat: number; hitRate: number } };
export type Backtest = { generatedAt: string; net: Tercile; headline: Tercile; split90: Split; split90Clean: Split; split30: Split };

export type Attest = { cluster: string; signature: string; slot: number | null; memo: string; snapshotSha256: string; backtestSha256: string; snapshotAt: string; signer: string; stampedAt: string } | null;
export type StampCheck = { ok: boolean; memo: string | null; snapshot: string; backtest: string; slot: number | null; blockTime: number | null };

const DEVNET_RPC = "https://api.devnet.solana.com";
const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
async function sha256hex(text: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Recomputes the hashes of the files this page serves and compares them with the memo stored on Solana devnet. */
export async function checkStamp(a: NonNullable<Attest>): Promise<StampCheck> {
  const [tx, snapText, btText] = await Promise.all([
    fetch(DEVNET_RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransaction", params: [a.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }] }),
    }).then((r) => r.json()),
    fetch("/data/snapshot.json", { cache: "no-store" }).then((r) => r.text()),
    fetch("/data/backtest.json", { cache: "no-store" }).then((r) => r.text()),
  ]);
  const ixs: { program?: string; programId?: string; parsed?: unknown }[] = tx?.result?.transaction?.message?.instructions ?? [];
  const ix = ixs.find((i) => i.programId === MEMO_PROGRAM || i.program === "spl-memo");
  const memo = typeof ix?.parsed === "string" ? ix.parsed : null;
  const snap = JSON.parse(snapText);
  delete snap.sha256;
  const snapshot = await sha256hex(JSON.stringify(snap));
  const backtest = await sha256hex(btText);
  const ok = !!memo && memo.includes(`snapshot=${snapshot}`) && memo.includes(`backtest=${backtest}`);
  return { ok, memo, snapshot, backtest, slot: tx?.result?.slot ?? null, blockTime: tx?.result?.blockTime ?? null };
}

export const VERDICTS: Verdict[] = ["ballast", "light", "trap", "adrift"];

export async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${r.status}`);
  return (await r.json()) as T;
}

export function fmt(locale: string) {
  const usd = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
  const usdExact = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumSignificantDigits: 4 });
  const pct = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const pctPlain = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const num = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const x = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return {
    usd: (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : usd.format(v)),
    price: (v: number | null | undefined) => (v == null ? "–" : usdExact.format(v)),
    pct: (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : pct.format(v)),
    pctPlain: (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "–" : pctPlain.format(v)),
    num: (v: number | null | undefined) => (v == null ? "–" : num.format(v)),
    x: (v: number | null | undefined) => (v == null ? "–" : `${x.format(v)}×`),
    date: (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC",
    day: (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: "medium", timeZone: "UTC" }),
  };
}
export type Fmt = ReturnType<typeof fmt>;

/** Base58 Solana address check (32-byte keys encode to 32-44 chars). */
export const isAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());
