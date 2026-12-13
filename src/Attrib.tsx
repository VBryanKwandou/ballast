import { useI18n } from "./i18n";
import en from "./i18n/en";

// CoinGecko attribution, worded per https://brand.coingecko.com/resources/attribution-guide.
// Shown next to every set of numbers that uses CoinGecko data, with the other sources named beside it.
export function Attrib({ sources = true }: { sources?: boolean }) {
  const { t } = useI18n();
  const s = t.attrib ?? en.attrib;
  return (
    <div className="attrib-block">
      <p className="attrib">
        Data powered by{" "}
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="cg">
          <img src="/coingecko.png" alt="CoinGecko" width="18" height="18" /> CoinGecko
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
