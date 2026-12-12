import { useEffect, useMemo, useRef, useState } from "react";
import { I18nCtx, initialLang, hasChoice, geoLang, loadDict, localeOf, persistLang, DICTS, type Lang, type Dict } from "./i18n";
import en from "./i18n/en";
import { LangPicker } from "./LangPicker";
import { ThemeToggle } from "./ThemeToggle";
import { WalletButton } from "./WalletConnect";
import { Hull, Mark } from "./Hull";
import { Board, Logo, Tag } from "./Board";
import { WalletSection, CheckSection, BacktestSection, MethodSection } from "./Sections";
import { fmt, getJSON, type Snapshot, type Backtest, type Attest, type Row } from "./data";

const REPO = "https://github.com/bryankwandou/ballast";

export default function App() {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [dict, setDict] = useState<Dict>(DICTS[lang] ?? en);
  const [loading, setLoading] = useState<Lang | null>(null);
  // Only the latest request may land: a slow translation file must not overwrite a newer choice.
  const wanted = useRef<Lang>(lang);
  const setLang = (l: Lang, save = true) => {
    wanted.current = l;
    setLoading(l);
    loadDict(l)
      .then((d) => {
        if (wanted.current !== l) return;
        setDict(d);
        setLangState(l);
        persistLang(l, save);
      })
      .catch(() => {})
      .finally(() => { if (wanted.current === l) setLoading(null); });
  };
  useEffect(() => {
    if (!DICTS[lang]) setLang(lang, false);
    else persistLang(lang, false);
    // First visit: open in the language of the visitor's country (US -> English). Never saved, and a
    // pick made in the menu meanwhile wins.
    if (!hasChoice()) geoLang().then((g) => { if (g && g !== lang && !hasChoice()) setLang(g, false); });
    /* eslint-disable-next-line */
  }, []);
  const f = useMemo(() => fmt(localeOf(lang)), [lang]);

  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [bt, setBt] = useState<Backtest | null>(null);
  const [live, setLive] = useState(false);
  const [attest, setAttest] = useState<Attest>(null);
  useEffect(() => {
    getJSON<Snapshot>("/data/snapshot.json").then(setSnap).catch(() => {});
    getJSON<Backtest>("/data/backtest.json").then(setBt).catch(() => {});
    getJSON<NonNullable<Attest>>("/data/attest.json").then(setAttest).catch(() => {});
    // fresher numbers from the API (CoinGecko live, cached at the edge for an hour)
    getJSON<Snapshot>("/api/snapshot")
      .then((s) => { if (s?.rows?.length) { setSnap(s); setLive(true); } })
      .catch(() => {});
  }, []);

  const rows = snap?.rows ?? [];
  // hero default: the trap paying holders the most, preferring one whose supply did not jump in a single day
  // (a one-day jump can be a data reclassification, which would make a poor first example)
  const heroDefault = useMemo(() => {
    const traps = rows.filter((r) => r.verdict === "trap").sort((a, b) => (b.metrics?.holderRevenue ?? 0) - (a.metrics?.holderRevenue ?? 0));
    return traps.find((r) => (r.supplyJump?.jump ?? 0) <= 0.05) ?? traps[0] ?? rows[0];
  }, [rows]);
  const [heroSym, setHeroSym] = useState<string | null>(null);
  const hero: Row | undefined = rows.find((r) => r.sym === heroSym) ?? heroDefault;

  // scroll reveal + pointer parallax
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [rows.length, bt]);

  const t = dict;
  return (
    <I18nCtx.Provider value={{ lang, t, setLang, loading }}>
      <a className="skip" href="#main">{t.nav.skip}</a>
      <header className="top">
        <a className="brand" href="#top" aria-label="Ballast">
          <Mark />
          <span>Ballast</span>
        </a>
        <nav className="nav" aria-label="Sections">
          <a href="#board">{t.nav.board}</a>
          <a href="#wallet">{t.nav.wallet}</a>
          <a href="#check">{t.nav.check}</a>
          <a href="#backtest">{t.nav.backtest}</a>
          <a href="#method">{t.nav.method}</a>
        </nav>
        <div className="top-tools">
          <LangPicker />
          <ThemeToggle />
          <WalletButton />
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="hero-copy">
            <p className="kicker">{t.hero.kicker}</p>
            <h1>
              <span className="h1-line"><span>{t.hero.title1}</span></span>
              <span className="h1-line soft"><span>{t.hero.title2}</span></span>
            </h1>
            <p className="lede">{t.hero.sub.replace("{0}", String(rows.length || 16))}</p>
            <div className="cta">
              <a className="btn" href="#board">{t.hero.ctaBoard}</a>
              <a className="btn ghost" href="#wallet">{t.hero.ctaWallet}</a>
            </div>
            {snap && <p className="asof">{t.hero.updated(f.date(snap.generatedAt))}</p>}
          </div>
          <div className="hero-visual">
            {hero ? (
              <>
                <Hull row={hero} f={f} />
                <p className="hook" aria-live="polite">{t.hero.hookLine(hero.sym, f.pctPlain(hero.metrics?.headlineYield), f.pct(hero.metrics?.netYield))}</p>
                <div className="hook-stats">
                  <div><b className="up">{f.usd(hero.metrics?.holderRevenue)}</b><span>{t.hero.hookPaid}</span></div>
                  <div><b className="down">−{f.usd(hero.metrics?.dilution)}</b><span>{t.hero.hookDiluted}</span></div>
                  <div><b className={(hero.metrics?.net ?? 0) > 0 ? "pos" : "neg"}>{f.usd(hero.metrics?.net)}</b><span>{t.hero.hookNet}</span></div>
                </div>
                <div className="picker" role="group" aria-label={t.hero.pick}>
                  {rows.map((r) => (
                    <button key={r.sym} type="button" aria-pressed={r.sym === hero.sym} onClick={() => setHeroSym(r.sym)} className={`v-${r.verdict}`}>
                      <Logo r={r} size={18} />
                      {r.sym}
                    </button>
                  ))}
                </div>
                <div className="hero-tag"><Tag v={hero.verdict} /></div>
              </>
            ) : (
              <div className="hull-skeleton" aria-hidden="true" />
            )}
          </div>
        </section>

        <section id="board" className="sec reveal">
          <div className="sec-head">
            <h2>{t.board.title}</h2>
            <p>{t.board.sub.replace("{0}", String(rows.length))}</p>
          </div>
          {rows.length ? <Board rows={rows} f={f} live={live} /> : <div className="table-skeleton" aria-hidden="true" />}
        </section>

        <WalletSection rows={rows} f={f} />
        <CheckSection f={f} examples={rows.filter((r) => r.mint).slice(0, 4).map((r) => ({ sym: r.sym, mint: r.mint as string }))} />
        <BacktestSection bt={bt} f={f} />
        <MethodSection attest={attest} />
      </main>

      <footer className="foot">
        <div className="foot-brand"><Mark size={22} /> Ballast</div>
        <p className="attrib">
          {t.footer.data}{" "}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="cg">
            <img src="/coingecko.png" alt="" width="18" height="18" /> CoinGecko
          </a>
          . {t.footer.revenue}
        </p>
        <p className="dim">{t.footer.disclaimer}</p>
        <p className="dim">{t.footer.built} <a href={REPO} target="_blank" rel="noreferrer">{t.footer.repo}</a></p>
      </footer>
    </I18nCtx.Provider>
  );
}
