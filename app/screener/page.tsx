/**
 * Fundamental Screener (server component).
 *
 * Builds a candidate universe from CONFIRMED-accessible FMP endpoints
 * (biggest-gainers + most-active — the company-screener endpoint is Premium and
 * deliberately avoided), dedupes into a pool, then computes the deterministic
 * 5-pillar fundamental score for a bounded slice (to respect the free-tier
 * 250/day quota; the client caches ratios/metrics per symbol). Real data only —
 * candidates with no score are dropped, never mocked. The client component does
 * all filtering/sorting and gates display on tier >= 2 (Inform+).
 */
import Shell from "../shell";
import ScreenerPage, { type ScreenerRow } from "./ScreenerPage";
import { getBiggestGainers, getMostActive, fmpConfigured } from "@/lib/fmp/client";
import { getFundamentalScore } from "@/lib/fmp/scoring";

// Cap how many candidates we score per request. Each scored symbol costs a few
// FMP calls (ratios + key-metrics + growth), so we keep this small to stay well
// under the lower-tier daily quota; the client's built-in caching absorbs repeats.
const SCORE_CAP = 40;

async function buildRows(): Promise<ScreenerRow[]> {
  // Candidate universe from confirmed-accessible movers endpoints.
  const [gainers, active] = await Promise.all([getBiggestGainers(), getMostActive()]);

  // Dedupe into a candidate pool keyed by symbol, preserving the live quote
  // (price / day-change) so we never re-fetch a quote per symbol.
  const pool = new Map<string, { name: string; price: number; changePct: number }>();
  for (const q of [...gainers, ...active]) {
    if (!q.symbol || pool.has(q.symbol)) continue;
    pool.set(q.symbol, { name: q.name, price: q.price, changePct: q.changePct });
  }

  const candidates = [...pool.entries()].slice(0, SCORE_CAP);

  const scored = await Promise.all(
    candidates.map(async ([symbol, quote]) => {
      const s = await getFundamentalScore(symbol);
      if (!s) return null; // skip candidates with no score — never mock
      const r = s.ratios;
      const pe = Number(r.priceToEarningsRatioTTM);
      const netMargin = Number(r.netProfitMarginTTM);
      const row: ScreenerRow = {
        ticker: symbol,
        name: quote.name,
        price: quote.price,
        changePct: quote.changePct,
        composite: s.composite,
        label: s.label,
        pe: Number.isFinite(pe) ? pe : null,
        netMargin: Number.isFinite(netMargin) ? netMargin : null,
      };
      return row;
    })
  );

  return scored
    .filter((r): r is ScreenerRow => r !== null)
    .sort((a, b) => b.composite - a.composite);
}

export default async function Screener() {
  const configured = fmpConfigured();
  const rows = configured ? await buildRows() : [];
  return (
    <Shell>
      <ScreenerPage rows={rows} configured={configured} />
    </Shell>
  );
}
