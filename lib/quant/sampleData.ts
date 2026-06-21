/**
 * Illustrative sample return series so the research tools render without API
 * keys (graceful-degradation pattern). These are SYNTHETIC — generated
 * deterministically from drift/vol assumptions, not real market data. Wiring
 * real FMP price history is the next step (see docs/QUANT_ROADMAP.md).
 */

export interface AssetSeries {
  ticker: string;
  name: string;
  /** Per-period (monthly) simple returns. */
  monthlyReturns: number[];
  /** True for the broad-market proxy used as the beta benchmark. */
  benchmark?: boolean;
}

export const SAMPLE_PERIODS_PER_YEAR = 12;
export const SAMPLE_RISK_FREE_ANNUAL = 0.03;
export const SAMPLE_MONTHS = 36;

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal variate via Box-Muller. */
function genReturns(seed: number, monthlyDrift: number, monthlyVol: number, n = SAMPLE_MONTHS): number[] {
  const rand = mulberry32(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const u1 = Math.max(1e-9, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    out.push(monthlyDrift + monthlyVol * z);
  }
  return out;
}

export const sampleAssets: AssetSeries[] = [
  { ticker: "NVDA", name: "NVIDIA", monthlyReturns: genReturns(11, 0.034, 0.115) },
  { ticker: "AAPL", name: "Apple", monthlyReturns: genReturns(23, 0.018, 0.070) },
  { ticker: "MSFT", name: "Microsoft", monthlyReturns: genReturns(37, 0.020, 0.060) },
  { ticker: "VWCE", name: "FTSE All-World ETF", monthlyReturns: genReturns(53, 0.010, 0.042), benchmark: true },
  { ticker: "AGGG", name: "Global Aggregate Bond ETF", monthlyReturns: genReturns(71, 0.003, 0.018) },
];
