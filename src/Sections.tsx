import { useEffect, useState, type FormEvent } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import type { Row, Fmt, Backtest, Metrics, Verdict, Attest, StampCheck } from "./data";
import { checkStamp } from "./data";
import { getJSON, isAddress } from "./data";
import { useI18n } from "./i18n";
import { Logo, Tag, Detail } from "./Board";
import { Attrib } from "./Attrib";
import en from "./i18n/en";

type Holding = { sym: string; mint: string; amount: number };

/** Holdings from Solana mainnet, matched to the board. */
export function WalletSection({ rows, f }: { rows: Row[]; f: Fmt }) {
  const { t } = useI18n();
  const { publicKey } = useWallet();
  const [addr, setAddr] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error" | "invalid" | "done">("idle");
  const [hold, setHold] = useState<Holding[]>([]);
  const [open, setOpen] = useState<Row | null>(null);

  const run = async (a: string) => {
    if (!isAddress(a)) return setState("invalid");
    setState("loading");
    try {
      const j = await getJSON<{ holdings: Holding[] }>(`/api/wallet?owner=${encodeURIComponent(a.trim())}`);
      setHold(j.holdings);
      setState("done");
    } catch {
      setState("error");
    }
  };
  useEffect(() => {
    if (publicKey) {
      const a = publicKey.toBase58();
      setAddr(a);
      run(a);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicKey]);
  const submit = (e: FormEvent) => { e.preventDefault(); run(addr); };

  const items = hold
    .map((h) => ({ h, r: rows.find((r) => r.sym === h.sym) }))
    .filter((x): x is { h: Holding; r: Row } => !!x.r)
    .map(({ h, r }) => ({ h, r, value: h.amount * (r.price ?? 0) }))
    .sort((a, b) => b.value - a.value);
  const total = items.reduce((s, x) => s + x.value, 0);
  const blended = total > 0 ? items.reduce((s, x) => s + x.value * (x.r.metrics?.netYield ?? 0), 0) / total : null;

  return (
    <section id="wallet" className="sec reveal">
      <div className="sec-head">
        <h2>{t.wallet.title}</h2>
        <p>{t.wallet.sub}</p>
      </div>
      <form className="addr-form" onSubmit={submit}>
        <label className="sr" htmlFor="addr">{t.wallet.paste}</label>
        <input id="addr" name="wallet" value={addr} onChange={(e) => { setAddr(e.target.value); setState("idle"); }} placeholder={t.wallet.paste} spellCheck={false} autoComplete="off" />
        <button className="btn" type="submit" disabled={state === "loading"}>{state === "loading" ? t.wallet.reading : t.wallet.check}</button>
      </form>
      {state === "invalid" && <p className="msg neg" role="alert">{t.wallet.invalid}</p>}
      {state === "error" && <p className="msg neg" role="alert">{t.wallet.error}</p>}
      {state === "done" && items.length === 0 && <p className="msg">{t.wallet.empty.replace("{0}", String(rows.length))}</p>}
      {state === "done" && items.length > 0 && (
        <div className="bag">
          <div className="bag-sum">
            <div><span>{t.wallet.total}</span><b>{f.usd(total)}</b></div>
            <div><span>{t.wallet.blended}</span><b className={(blended ?? 0) > 0 ? "pos" : "neg"}>{f.pct(blended)}</b><small>{t.wallet.perYear(f.usd((blended ?? 0) * total))}</small></div>
            <p className="dim">{t.wallet.blendedNote}</p>
          </div>
          <ul className="bag-list">
            {items.map(({ h, r, value }, i) => (
              <li key={h.mint} style={{ animationDelay: `${i * 60}ms` }}>
                <button type="button" onClick={() => setOpen(r)}>
                  <Logo r={r} />
                  <span className="bag-name"><b>{r.sym}</b><small>{f.num(h.amount)} · {f.usd(value)}</small></span>
                  <span className={(r.metrics?.netYield ?? 0) > 0 ? "pos" : "neg"}>{f.pct(r.metrics?.netYield)}</span>
                  <Tag v={r.verdict} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && <Detail row={open} f={f} onClose={() => setOpen(null)} />}
    </section>
  );
}

type CheckResult = { found: boolean; name?: string; symbol?: string; image?: string | null; cg?: string | null; llama?: string | null; metrics?: Metrics | null; verdict?: Verdict; mcap?: number | null; onchain?: { mintAuthority: string | null; supply: number } | null };

export function CheckSection({ f, examples }: { f: Fmt; examples: { sym: string; mint: string }[] }) {
  const { t } = useI18n();
  const [mint, setMint] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error" | "invalid" | "done">("idle");
  const [res, setRes] = useState<CheckResult | null>(null);
  const run = async (m: string) => {
    if (!isAddress(m)) return setState("invalid");
    setState("loading");
    try {
      setRes(await getJSON<CheckResult>(`/api/check?mint=${encodeURIComponent(m.trim())}`));
      setState("done");
    } catch {
      setState("error");
    }
  };
  const m = res?.metrics;
  return (
    <section id="check" className="sec reveal">
      <div className="sec-head">
        <h2>{t.check.title}</h2>
        <p>{t.check.sub}</p>
      </div>
      <form className="addr-form" onSubmit={(e) => { e.preventDefault(); run(mint); }}>
        <label className="sr" htmlFor="mint">{t.check.paste}</label>
        <input id="mint" name="mint" value={mint} onChange={(e) => { setMint(e.target.value); setState("idle"); }} placeholder={t.check.paste} spellCheck={false} autoComplete="off" />
        <button className="btn" type="submit" disabled={state === "loading"}>{state === "loading" ? t.check.reading : t.check.go}</button>
      </form>
      <p className="examples">
        {t.check.examples}:{" "}
        {examples.map((e) => (
          <button key={e.mint} type="button" className="linkish" onClick={() => { setMint(e.mint); run(e.mint); }}>{e.sym}</button>
        ))}
      </p>
      {state === "invalid" && <p className="msg neg" role="alert">{t.wallet.invalid}</p>}
      {state === "error" && <p className="msg neg" role="alert">{t.wallet.error}</p>}
      {state === "done" && res && !res.found && <p className="msg">{t.check.notFound}</p>}
      {state === "done" && res?.found && (
        <div className="check-card">
          <header>
            <Logo r={{ image: res.image ?? null, sym: res.symbol ?? "?" }} size={40} />
            <div><b>{res.name}</b> <span className="dim">{res.symbol}</span><br /><small>{f.usd(res.mcap)}</small></div>
            {res.verdict && <Tag v={res.verdict} />}
          </header>
          {m ? (
            <div className="sheet-stats">
              <div><span>{t.board.paid}</span>{res.llama ? <b className="up">{f.usd(m.holderRevenue)}</b> : <b className="dim">{(t.attrib ?? en.attrib).noData}</b>}</div>
              <div><span>{t.board.diluted}</span><b className="down">{f.usd(m.dilution)}</b></div>
              <div><span>{t.board.headline}</span><b>{f.pctPlain(m.headlineYield)}</b></div>
              <div><span>{t.board.net}</span><b className={m.netYield > 0 ? "pos" : "neg"}>{f.pct(m.netYield)}</b></div>
            </div>
          ) : <p className="dim">{t.verdict.unknownLong}</p>}
          {!res.llama && <p className="dim">{(t.attrib ?? en.attrib).noDataNote}</p>}
          <Attrib />
          {res.onchain && <p className="dim">{t.detail.mintAuth}: <span className={res.onchain.mintAuthority ? "neg" : "pos"}>{res.onchain.mintAuthority ? t.detail.mintOn : t.detail.mintOff}</span></p>}
        </div>
      )}
    </section>
  );
}

export function BacktestSection({ bt, f }: { bt: Backtest | null; f: Fmt }) {
  const { t } = useI18n();
  if (!bt) return null;
  const s = bt.split90;
  const max = Math.max(0.01, ...s.periods.map((p) => Math.abs(p.posRet - p.negRet)));
  return (
    <section id="backtest" className="sec reveal">
      <div className="sec-head">
        <h2>{t.backtest.title}</h2>
        <p>{t.backtest.sub}</p>
      </div>
      <div className="bt-grid">
        <div className="bt-big">
          <p className="bt-label">{t.backtest.next90}</p>
          <div className="bt-pair">
            <div><span>{t.backtest.pos}</span><b className="pos">{f.pct(s.summary.posMean)}</b></div>
            <div><span>{t.backtest.neg}</span><b className="neg">{f.pct(s.summary.negMean)}</b></div>
            <div><span>{t.backtest.gap}</span><b>{f.pct(s.summary.meanDiff)}</b></div>
          </div>
          <p className="dim">{t.backtest.periods(s.summary.periods)} · {t.backtest.hit(f.pctPlain(s.summary.hitRate))}</p>
          <p className="bt-hint">{(t.attrib ?? en.attrib).hint(s.summary.tStat.toFixed(2))}</p>
        </div>
        <div className="bt-chart">
          <p className="bt-label">{t.backtest.chart}</p>
          <div className="bars" role="img" aria-label={t.backtest.chart}>
            {s.periods.map((p, i) => {
              const d = p.posRet - p.negRet;
              return (
                <div key={p.date} className="bar-col" title={`${p.date}: ${f.pct(d)}`} style={{ animationDelay: `${i * 45}ms` }}>
                  <i className={d >= 0 ? "pos" : "neg"} style={{ height: `${(Math.abs(d) / max) * 50}%`, [d >= 0 ? "bottom" : "top"]: "50%" }} />
                </div>
              );
            })}
          </div>
          <div className="bars-axis"><span>{s.periods[0]?.date}</span><span>{s.periods[s.periods.length - 1]?.date}</span></div>
        </div>
      </div>
      <div className="caveat">
        <h3>{t.backtest.caveatTitle}</h3>
        <ol>
          <li>{t.backtest.caveat1.replace("{0}", s.summary.tStat.toFixed(2)).replace("{1}", String(bt.split90Clean.summary.periods))}</li>
          <li>{t.backtest.caveat2}</li>
          <li>{t.backtest.caveat3.replace("{0}", f.pct(bt.net.summary.meanSpread)).replace("{1}", bt.net.summary.tStat.toFixed(2))}</li>
        </ol>
      </div>
    </section>
  );
}

function StampCard({ a }: { a: NonNullable<Attest> }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [res, setRes] = useState<StampCheck | null>(null);
  const run = async () => {
    setState("busy");
    try { setRes(await checkStamp(a)); setState("done"); } catch { setState("error"); }
  };
  const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;
  return (
    <div className="proof">
      <h3>{t.method.proofTitle}</h3>
      <p>{t.method.proof}</p>
      <p className="proof-scope"><b>{(t.attrib ?? en.attrib).stampScope}</b></p>
      <dl className="facts proof-facts">
        <div><dt>{t.method.proofSnapshot}</dt><dd><code title={a.snapshotSha256}>{short(a.snapshotSha256)}</code></dd></div>
        <div><dt>{t.method.proofBacktest}</dt><dd><code title={a.backtestSha256}>{short(a.backtestSha256)}</code></dd></div>
        <div><dt>{t.method.proofSigner}</dt><dd><code title={a.signer}>{short(a.signer)}</code></dd></div>
      </dl>
      <div className="proof-actions">
        <button type="button" className="btn primary" onClick={run} disabled={state === "busy"}>{state === "busy" ? t.method.verifying : t.method.verify}</button>
        <a className="btn ghost" href={`https://explorer.solana.com/tx/${a.signature}?cluster=devnet`} target="_blank" rel="noreferrer">{t.method.proofTx}</a>
      </div>
      <p className="proof-result" aria-live="polite">
        {state === "done" && res && (res.ok ? <span className="pos">{t.method.verifyOk(String(res.slot ?? a.slot ?? ""))}</span> : <span className="neg">{t.method.verifyBad}</span>)}
        {state === "error" && <span className="neg">{t.method.verifyErr}</span>}
      </p>
    </div>
  );
}

export function MethodSection({ attest }: { attest: Attest }) {
  const { t } = useI18n();
  return (
    <section id="method" className="sec reveal">
      <div className="sec-head"><h2>{t.method.title}</h2></div>
      <p className="formula"><code>{t.method.formula}</code></p>
      <div className="method-grid">
        <ol className="steps">
          <li>{t.method.f1}</li>
          <li>{t.method.f2}</li>
          <li>{t.method.f3}</li>
          <li>{t.method.f4}</li>
        </ol>
        <div>
          <h3>{t.method.limitsTitle}</h3>
          <ul className="limits">
            <li>{t.method.l1}</li>
            <li>{t.method.l2}</li>
            <li>{t.method.l3}</li>
          </ul>
        </div>
      </div>
      {attest && <StampCard a={attest} />}
    </section>
  );
}
