import { useMemo } from "react";
import type { Row, Fmt } from "./data";
import { useI18n } from "./i18n";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Plimsoll mark: the load-line circle painted on ship hulls. Used as the Ballast logo. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg className="mark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <path d="M2.5 16h27" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path className="mark-keel" d="M10 23.5h12l-2 4h-8z" fill="currentColor" />
    </svg>
  );
}

/**
 * The hero: a hull that sits on the water according to the token's net yield.
 * Payouts lift it, new supply pulls it under. One number drives the whole picture.
 */
export function Hull({ row, f }: { row: Row; f: Fmt }) {
  const { t } = useI18n();
  const net = row.metrics?.netYield ?? 0;
  const sink = clamp(-net * 160, -40, 118);
  const tilt = clamp(-net * 7, 0, 9);
  const lift = clamp(Math.log10(1 + (row.metrics?.holderRevenue ?? 0) / 1e6) * 26, 6, 80);
  const pull = clamp(Math.log10(1 + (row.metrics?.dilution ?? 0) / 1e6) * 26, 0, 80);
  const waves = useMemo(() => {
    const seg = (amp: number, len: number) => {
      let d = `M0 0`;
      for (let x = 0; x < 1600; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`;
      return `${d} V 200 H 0 Z`;
    };
    return [seg(7, 120), seg(5, 90)];
  }, []);
  return (
    <figure className={`hull v-${row.verdict}`} aria-label={t.hero.hookLine(row.sym, f.pctPlain(row.metrics?.headlineYield), f.pct(net))}>
      <svg viewBox="0 0 640 380" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sea-1)" />
            <stop offset="1" stopColor="var(--sea-2)" />
          </linearGradient>
          <clipPath id="above"><rect x="0" y="0" width="640" height="236" /></clipPath>
          <clipPath id="below"><rect x="0" y="236" width="640" height="200" /></clipPath>
        </defs>
        {/* load-line scale on the left */}
        <g className="scale">
          {[-40, 0, 40, 80].map((y, i) => (
            <g key={y} transform={`translate(34 ${236 + y})`}>
              <path d="M0 0h22" />
              <text x="28" y="4">{["+25%", "0", "−25%", "−50%"][i]}</text>
            </g>
          ))}
        </g>
        <g className="ship" style={{ transform: `translate(0px, ${sink}px) rotate(${tilt}deg)` }}>
          <g className="ship-bob">
            {/* lift arrow (payouts) */}
            <g className="force up" style={{ opacity: lift > 6 ? 1 : 0.25 }}>
              <path d={`M250 ${150 - lift} v${lift + 8}`} />
              <path d={`M243 ${158 - lift} l7 -10 l7 10`} />
            </g>
            {/* hull */}
            <path className="hull-body" d="M170 200 h300 l-34 62 q-4 8 -14 8 h-206 q-10 0 -14 -8 z" />
            <path className="hull-deck" d="M210 200 v-34 h96 v34 M318 200 v-58 h70 v58" />
            <path className="hull-stack" d="M352 142 v-26 h20 v26" />
            <g className="plimsoll" transform="translate(286 234)">
              <circle r="13" />
              <path d="M-19 0 h38" />
            </g>
            {/* weight hanging from the keel (new supply) */}
            <g className="force down" style={{ opacity: pull > 2 ? 1 : 0.2 }}>
              <path d={`M392 270 v${18 + pull}`} />
              <path className="weight" d={`M376 ${288 + pull} h32 l6 22 h-44 z`} />
            </g>
          </g>
        </g>
        {/* water drawn twice: a translucent front layer hides the submerged part */}
        <g clipPath="url(#below)">
          <g className="wave w1" transform="translate(0 236)"><path d={waves[0]} fill="url(#sea)" /></g>
        </g>
        <g className="wave w2" transform="translate(0 240)"><path d={waves[1]} className="sea-front" /></g>
        <path className="waterline" d="M0 236 H640" />
      </svg>
    </figure>
  );
}
