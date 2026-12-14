import { useI18n } from "./i18n";
import en from "./i18n/en";

// CoinGecko & GeckoTerminal attribution, worded per https://brand.coingecko.com/resources/attribution-guide.
// Shown next to every set of numbers that uses CoinGecko data, with the other sources named beside it.
export function Attrib({ sources = true }: { sources?: boolean }) {
  const { t } = useI18n();
  const s = t.attrib ?? en.attrib;
  return (
    <div className="attrib-block">
      <p className="attrib">
        <span>Powered by </span>
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="cg" aria-label="Powered by CoinGecko API">
          <img src="/brand/coingecko-dark.png" alt="CoinGecko API" width={512} height={89} className="cg-logo cg-logo-dark" />
          <img src="/brand/coingecko-light.png" alt="CoinGecko API" width={512} height={89} className="cg-logo cg-logo-light" />
        </a>
        <span className="attrib-sep" aria-hidden="true">·</span>
        <a href="https://www.geckoterminal.com" target="_blank" rel="noreferrer" className="cg">
          <img src="/brand/geckoterminal-symbol.svg" alt="" aria-hidden="true" width={16} height={16} />
          <span>On-chain data provided by GeckoTerminal</span>
        </a>
      </p>
      {sources && (
        <p className="attrib-src">
          <span>{s.paid}</span>
          <span>{s.supply}</span>
          <span>{s.chain}</span>
        </p>
      )}
    </div>
  );
}
