import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Row, Fmt, Verdict } from "./data";
import { VERDICTS } from "./data";
import { useI18n } from "./i18n";
import en from "./i18n/en";
import { Attrib } from "./Attrib";
import { BURN_SRC } from "./burn";

type Key = "mcap" | "paid" | "diluted" | "headline" | "net";
const val = (r: Row, k: Key) =>
  k === "mcap" ? r.mcap ?? 0
  : k === "paid" ? r.metrics?.holderRevenue ?? 0
  : k === "diluted" ? r.metrics?.dilution ?? 0
  : k === "headline" ? r.metrics?.headlineYield ?? -9
  : r.metrics?.netYield ?? -9;

export function Tag({ v }: { v: Verdict }) {
  const { t } = useI18n();
  return (
    <span className={`tag t-${v}`} title={t.verdict[`${v}Long` as const]}>
      <svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true">
        <path d="M1 5h14l-2.4 4.6q-.6 1.4-2 1.4H5.4q-1.4 0-2-1.4z" />
        <path className="tag-line" d="M0 6.5h16" />
      </svg>
      {t.verdict[v]}
    </span>
  );
}

export function Logo({ r, size = 28 }: { r: Pick<Row, "image" | "sym">; size?: number }) {
  const [bad, setBad] = useState(false);
  if (!r.image || bad) return <span className="tlogo fallback" style={{ width: size, height: size }} aria-hidden="true">{r.sym.slice(0, 2)}</span>;
  return <img className="tlogo" src={r.image} alt="" width={size} height={size} loading="lazy" onError={() => setBad(true)} />;
}

function MintChip({ r }: { r: Row }) {
  const { t } = useI18n();
  const a = t.attrib ?? en.attrib;
  const oc = r.onchain;
  const label = oc ? (oc.mintAuthority ? a.mintOpen : a.mintFixed) + (oc.freezeAuthority ? ` · ${a.freezeOn}` : "") : a.explorer;
  return (
    <a className={`mint-chip ${oc?.mintAuthority ? "neg" : "pos"}`} href={`https://explorer.solana.com/address/${r.mint}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} title={a.explorer}>
      {label} ↗
    </a>
  );
}

/** Net yield if the single largest one-day supply jump is taken out (same snapshot, same formula). */
export function exJump(r: Row) {
  const m = r.metrics, j = r.supplyJump?.jump ?? 0;
  if (!m || j <= 0.05 || !m.price) return null;
  const k = 365 / 90;
  const s1 = m.supplyNow / (1 + j);
  const dil = Math.max(0, (s1 - m.supplyThen) * m.price * k + (m.burned ?? 0));
  return (m.holderRevenue - dil) / m.mcap;
}

export function Board({ rows, f, live }: { rows: Row[]; f: Fmt; live: boolean }) {
  const { t } = useI18n();
  const [key, setKey] = useState<Key>("net");
  const [dir, setDir] = useState<1 | -1>(-1);
  const [filter, setFilter] = useState<Verdict | "all">("all");
  const [open, setOpen] = useState<Row | null>(null);

  const sorted = useMemo(() => {
    const list = filter === "all" ? rows : rows.filter((r) => r.verdict === filter);
    return [...list].sort((a, b) => (val(a, key) - val(b, key)) * dir);
  }, [rows, key, dir, filter]);

  const head = (k: Key, label: string) => (
    <th scope="col" aria-sort={key === k ? (dir === -1 ? "descending" : "ascending") : "none"}>
      <button type="button" className="th-btn" onClick={() => (key === k ? setDir((d) => (d === 1 ? -1 : 1)) : (setKey(k), setDir(-1)))} title={t.board.sortBy(label)}>
        {label}
        <span className="th-arrow" aria-hidden="true">{key === k ? (dir === -1 ? "↓" : "↑") : ""}</span>
      </button>
    </th>
  );
  const counts = useMemo(() => Object.fromEntries(VERDICTS.map((v) => [v, rows.filter((r) => r.verdict === v).length])), [rows]);

  return (
    <>
      <div className="board-tools">
        <div className="seg" role="group" aria-label={t.board.verdict}>
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{t.board.filterAll} <b>{rows.length}</b></button>
          {VERDICTS.map((v) => (
            <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)} className={`f-${v}`}>
              {t.verdict[v]} <b>{counts[v]}</b>
            </button>
          ))}
        </div>
        <span className="src-note">{live ? t.board.live : t.board.cached}</span>
      </div>
      <div className="table-wrap">
        <table className="board">
          <thead>
            <tr>
              <th scope="col">{t.board.token}</th>
              {head("mcap", t.board.mcap)}
              {head("paid", t.board.paid)}
              {head("diluted", t.board.diluted)}
              {head("headline", t.board.headline)}
              {head("net", t.board.net)}
              <th scope="col">{t.board.pe}</th>
              <th scope="col">{t.board.verdict}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => {
              const m = r.metrics;
              const w = m ? Math.min(100, Math.abs(m.netYield) * 200) : 0;
              return (
                <tr key={r.sym} style={{ animationDelay: `${i * 35}ms` }} onClick={() => setOpen(r)} className={`v-${r.verdict}`}>
                  <th scope="row">
                    <button type="button" className="tok" onClick={(e) => { e.stopPropagation(); setOpen(r); }} aria-label={`${t.board.open}: ${r.name}`}>
                      <Logo r={r} />
                      <span><b>{r.sym}</b><small>{r.name}</small></span>
                    </button>
                    {r.mint && <MintChip r={r} />}
                    {r.burn && BURN_SRC[r.sym] ? <a className="mint-chip" href={BURN_SRC[r.sym].url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{(t.attrib ?? en.attrib).burnSrc(f.pctPlain(r.burn), BURN_SRC[r.sym].checked)} ↗</a> : null}
                  </th>
                  <td className="num">{f.usd(r.mcap)}</td>
                  <td className="num up">{m && m.holderRevenue > 0 ? f.usd(m.holderRevenue) : <span className="dim">{t.board.none}</span>}</td>
                  <td className="num down">{m && m.dilution > 0 ? f.usd(m.dilution) : <span className="dim">{t.board.none}</span>}</td>
                  <td className="num">{f.pctPlain(m?.headlineYield)}</td>
                  <td className="num net">
                    <span className={m && m.netYield > 0 ? "pos" : "neg"}>{f.pct(m?.netYield)}</span>
                    <span className="bar" aria-hidden="true"><i style={{ width: `${w}%` }} className={m && m.netYield > 0 ? "pos" : "neg"} /></span>
                  </td>
                  <td className="num pe">
                    <span>{m?.headlinePE ? f.x(m.headlinePE) : "–"}</span>
                    <span className="pe-arrow" aria-hidden="true">→</span>
                    <b>{m?.ballastPE ? f.x(m.ballastPE) : <span className="dim" title={t.board.noPE}>–<span className="sr">{t.board.noPE}</span></span>}</b>
                  </td>
                  <td><Tag v={r.verdict} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {open && <Detail row={open} f={f} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Side sheet with the 12-month chart, supply facts and the onchain check. */
export function Detail({ row, f, onClose }: { row: Row; f: Fmt; onClose: () => void }) {
  const { t } = useI18n();
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => { setClosing(true); window.setTimeout(onClose, 220); };
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const m = row.metrics;
  const h = row.history;
  const max = Math.max(1, ...h.map((p) => Math.max(p.holderRevenue, p.dilution)));
  const oc = row.onchain;
  const gap = oc?.supplyGapVsCoinGecko;
  return createPortal(
    <div className={closing ? "sheet-bg out" : "sheet-bg"} onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" ref={ref}>
        <button type="button" className="sheet-x" onClick={close} aria-label={t.detail.close}>×</button>
        <header className="sheet-head">
          <Logo r={row} size={44} />
          <div>
            <h2 id="sheet-title">{row.name}{row.name.toUpperCase() !== row.sym && <> <span className="dim">{row.sym}</span></>}</h2>
            <p>{t.detail.price} {f.price(row.price)} · {t.detail.change30} <span className={(row.change30d ?? 0) >= 0 ? "pos" : "neg"}>{f.pct((row.change30d ?? 0) / 100)}</span></p>
          </div>
        </header>
        <Tag v={row.verdict} />
        <p className="sheet-long">{t.verdict[`${row.verdict}Long` as const]}</p>
        <div className="sheet-stats">
          <div><span>{t.board.paid}</span><b className="up">{f.usd(m?.holderRevenue)}</b></div>
          <div><span>{t.board.diluted}</span><b className="down">{f.usd(m?.dilution)}</b></div>
          <div><span>{t.detail.pe}</span><b>{m?.headlinePE ? f.x(m.headlinePE) : "–"} → {m?.ballastPE ? f.x(m.ballastPE) : t.board.noPE}</b></div>
        </div>
        <div className="sheet-stats jump-cmp">
          <div><span>{(t.attrib ?? en.attrib).growth90}</span><b>{f.pct(m?.supplyGrowth)}</b></div>
          <div><span>{(t.attrib ?? en.attrib).netAnn}</span><b className={m && m.netYield > 0 ? "pos" : "neg"}>{f.pct(m?.netYield)}</b></div>
          {exJump(row) != null && row.supplyJump.at && <div><span>{(t.attrib ?? en.attrib).netExJump(f.day(row.supplyJump.at))}</span><b className={(exJump(row) ?? 0) > 0 ? "pos" : "neg"}>{f.pct(exJump(row))}</b></div>}
        </div>
        <Attrib />
        <p className="sheet-note">{!m || m.holderRevenue <= 0 ? t.detail.noRevenue : row.eaten && row.eaten > 0 ? t.detail.eaten(f.pctPlain(row.eaten)) : t.detail.noEat}</p>
        <h3>{t.detail.chartTitle}</h3>
        <div className="mini" role="img" aria-label={t.detail.chartTitle}>
          {h.map((p, i) => (
            <div className="mini-col" key={p.t} style={{ animationDelay: `${i * 40}ms` }} title={`${new Date(p.t).toISOString().slice(0, 7)} · ${t.detail.paid} ${f.usd(p.holderRevenue)} · ${t.detail.diluted} ${f.usd(p.dilution)}`}>
              <i className="up" style={{ height: `${(p.holderRevenue / max) * 100}%` }} />
              <i className="down" style={{ height: `${(p.dilution / max) * 100}%` }} />
              <small>{new Date(p.t).toLocaleDateString(undefined, { month: "narrow" })}</small>
            </div>
          ))}
        </div>
        <p className="legend"><span className="lg up" />{t.detail.paid}<span className="lg down" />{t.detail.diluted}</p>
        <dl className="facts">
          <div><dt>{t.detail.supply}</dt><dd>{f.num(m?.supplyThen)} → {f.num(m?.supplyNow)} ({f.pct(m?.supplyGrowth)})</dd></div>
          {row.burn ? <div><dt>{t.detail.burnT}</dt><dd>{t.detail.burn(f.pctPlain(row.burn), f.usd(m?.burned))}{BURN_SRC[row.sym] && <> · <a href={BURN_SRC[row.sym].url} target="_blank" rel="noreferrer">{(t.attrib ?? en.attrib).burnSrc(f.pctPlain(row.burn), BURN_SRC[row.sym].checked)} ↗</a></>}</dd></div> : null}
          {row.supplyJump?.jump > 0.05 && row.supplyJump.at && <div className="warn"><dt>!</dt><dd>{t.detail.jump(f.pctPlain(row.supplyJump.jump), f.day(row.supplyJump.at))}</dd></div>}
          <div><dt>{t.detail.overhang}</dt><dd>{f.pctPlain(row.overhang)}</dd></div>
        </dl>
        {oc && (
          <>
            <h3>{t.detail.onchain}</h3>
            <dl className="facts">
              <div><dt>{t.detail.mintAuth}</dt><dd className={oc.mintAuthority ? "neg" : "pos"}>{oc.mintAuthority ? t.detail.mintOn : t.detail.mintOff}</dd></div>
              <div><dt>{t.detail.onchainSupply}</dt><dd>{f.num(oc.supply)} · {gap != null && gap < -0.01 ? t.detail.gap(f.pctPlain(-gap)) : t.detail.gapOk}</dd></div>
            </dl>
          </>
        )}
        <h3>{t.detail.links}</h3>
        <p className="links">
          <a href={`https://www.coingecko.com/en/coins/${row.cg}`} target="_blank" rel="noreferrer">CoinGecko</a>
          <a href={`https://defillama.com/protocol/${row.llama}?holdersRevenue=true`} target="_blank" rel="noreferrer">DefiLlama</a>
          {row.mint && <a href={`https://explorer.solana.com/address/${row.mint}`} target="_blank" rel="noreferrer">Solana Explorer</a>}
        </p>
      </div>
    </div>,
    document.body,
  );
}
