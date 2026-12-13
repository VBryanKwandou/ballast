import { useEffect, useState } from "react";
import type { Fmt } from "./data";
import { getJSON } from "./data";
import { useI18n } from "./i18n";
import en from "./i18n/en";
import { Logo } from "./Board";
import { Attrib } from "./Attrib";

type LT = { generatedAt: string; rows: { cg: string; sym: string; name: string; image: string | null; mcap: number; supplyGrowth: number; dilutionYield: number; mint: string; llama: string | null }[] };

/** Second tier: the long tail, new-supply side only, with unknown holder revenue labelled as unknown. */
export function LongTailSection({ f }: { f: Fmt }) {
  const { t } = useI18n();
  const a = t.attrib ?? en.attrib;
  const [d, setD] = useState<LT | null>(null);
  useEffect(() => { getJSON<LT>("/data/longtail.json").then(setD).catch(() => {}); }, []);
  if (!d?.rows.length) return null;
  return (
    <section id="longtail" className="sec reveal">
      <div className="sec-head">
        <h2>{a.ltTitle}</h2>
        <p>{a.ltSub}</p>
      </div>
      <div className="table-wrap">
        <table className="board lt">
          <thead>
            <tr><th scope="col">{t.board.token}</th><th scope="col">{t.board.mcap}</th><th scope="col">{a.ltSupply}</th><th scope="col">{a.ltCost}</th><th scope="col">{a.ltRevenue}</th></tr>
          </thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.cg}>
                <th scope="row">
                  <span className="tok"><Logo r={r} /><span><b>{r.sym}</b><small>{r.name}</small></span></span>
                  <a className="mint-chip" href={`https://explorer.solana.com/address/${r.mint}`} target="_blank" rel="noreferrer">{a.explorer} ↗</a>
                </th>
                <td className="num">{f.usd(r.mcap)}</td>
                <td className="num">{f.pct(r.supplyGrowth)}</td>
                <td className={`num ${r.dilutionYield > 0 ? "down" : ""}`}>{f.pctPlain(r.dilutionYield)}</td>
                <td>{r.llama ? <span className="dim">{a.ltTracked}</span> : <span className="dim">{a.noData}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="dim">{a.ltAsOf(f.date(d.generatedAt))}</p>
      <Attrib />
    </section>
  );
}
