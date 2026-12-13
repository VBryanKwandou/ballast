import type { Row, Fmt } from "./data";
import { useI18n } from "./i18n";

/** Two bars, both in dollars per year: what holders are paid against the value of new supply. */
export function HeroBars({ row, f }: { row: Row; f: Fmt }) {
  const { t } = useI18n();
  const paid = row.metrics?.holderRevenue ?? 0;
  const dil = row.metrics?.dilution ?? 0;
  const max = Math.max(1, paid, dil);
  return (
    <div className="hero-bars" role="img" aria-label={`${row.sym}: ${f.usd(paid)} ${t.hero.hookPaid}, ${f.usd(dil)} ${t.hero.hookDiluted}`}>
      <div className="hb-row">
        <span className="hb-label">{t.hero.hookPaid}</span>
        <div className="hb-track"><i className="up" style={{ width: `${(paid / max) * 100}%` }} /></div>
        <b className="up">{f.usd(paid)}</b>
      </div>
      <div className="hb-row">
        <span className="hb-label">{t.hero.hookDiluted}</span>
        <div className="hb-track"><i className="down" style={{ width: `${(dil / max) * 100}%` }} /></div>
        <b className="down">{f.usd(dil)}</b>
      </div>
    </div>
  );
}
