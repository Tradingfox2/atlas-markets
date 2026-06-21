/**
 * Deterministic 5-pillar fundamental scoring computed from live FMP TTM ratios,
 * key metrics, and income-statement growth. No hardcoded values — every score
 * derives from the asset's real financials. Pillars map to RESEARCH.md §2.
 */
import { getRatiosTTM, getKeyMetricsTTM, getIncomeGrowth } from "./client";

export interface Pillar {
  name: string;
  score: number; // 0-100
  color: string; // CSS var
}

export interface FundamentalScore {
  composite: number;
  label: string;
  pillars: Pillar[];
  ratios: Record<string, number>; // raw TTM ratios for the detail panel
}

/** Map x within [lo, hi] to 0..100 (clamped). Higher input → higher score. */
function band(x: number, lo: number, hi: number): number {
  if (!Number.isFinite(x)) return NaN;
  return Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100));
}
/** Inverted band — lower input → higher score (for valuation multiples, leverage). */
function bandInv(x: number, lo: number, hi: number): number {
  if (!Number.isFinite(x) || x <= 0) return NaN;
  return Math.max(0, Math.min(100, ((hi - x) / (hi - lo)) * 100));
}
function avg(values: number[]): number {
  const valid = values.filter((v) => Number.isFinite(v));
  if (valid.length === 0) return NaN;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}
function colorFor(score: number): string {
  if (score >= 70) return "var(--teal)";
  if (score >= 50) return "var(--blue)";
  if (score >= 35) return "var(--amber)";
  return "var(--red)";
}
function labelFor(score: number): string {
  if (score >= 75) return "Strong";
  if (score >= 60) return "Good";
  if (score >= 45) return "Fair";
  return "Stretched";
}

/**
 * Pure scoring from already-fetched financials. Separated from the data fetch so
 * the math is deterministic and unit-testable. Returns null if ratios are absent
 * or no pillar can be computed.
 */
export function computeFundamentalScore(
  ratios: Record<string, number> | null,
  keyMetrics: Record<string, number> | null,
  growth: Record<string, number> | null
): FundamentalScore | null {
  if (!ratios) return null;

  const r = ratios;
  const km = keyMetrics ?? {};
  const g = growth ?? {};

  // Profitability — margins.
  const profitability = avg([
    band(r.netProfitMarginTTM, 0, 0.3),
    band(r.operatingProfitMarginTTM, 0, 0.3),
    band(r.grossProfitMarginTTM, 0.2, 0.7),
  ]);

  // Growth — revenue + EPS growth (field names differ across FMP shapes).
  const revGrowth = Number(g.revenueGrowth ?? g.growthRevenue);
  const epsGrowth = Number(g.epsgrowth ?? g.growthEPS ?? g.growthEpsdiluted);
  const growthScore = avg([band(revGrowth, 0, 0.3), band(epsGrowth, 0, 0.3)]);

  // Financial Health — liquidity + leverage + coverage.
  const ic = Number(r.interestCoverageRatioTTM);
  const financialHealth = avg([
    band(r.currentRatioTTM, 0.8, 2.5),
    bandInv(r.debtToEquityRatioTTM, 0, 2),
    ic > 0 ? band(ic, 1, 15) : NaN,
  ]);

  // Cash Generation — cash conversion quality.
  const fcfPerShare = Number(r.freeCashFlowPerShareTTM);
  const cashGen = avg([
    band(r.operatingCashFlowSalesRatioTTM, 0, 0.3),
    band(r.freeCashFlowOperatingCashFlowRatioTTM, 0.4, 1),
    Number.isFinite(fcfPerShare) ? (fcfPerShare > 0 ? 80 : 20) : NaN,
  ]);

  // Valuation — multiples (lower = cheaper = higher score).
  const valuation = avg([
    bandInv(r.priceToEarningsRatioTTM, 8, 45),
    bandInv(r.priceToSalesRatioTTM, 1, 15),
    bandInv(r.priceToFreeCashFlowRatioTTM, 8, 45),
  ]);

  const pillarDefs: { name: string; score: number }[] = [
    { name: "Profitability", score: profitability },
    { name: "Growth", score: growthScore },
    { name: "Financial Health", score: financialHealth },
    { name: "Cash Generation", score: cashGen },
    { name: "Valuation", score: valuation },
  ];

  const pillars: Pillar[] = pillarDefs
    .filter((p) => Number.isFinite(p.score))
    .map((p) => ({ name: p.name, score: Math.round(p.score), color: colorFor(p.score) }));

  if (pillars.length === 0) return null;

  const composite = Math.round(avg(pillars.map((p) => p.score)));

  // Surface a compact set of raw ratios for the detail panel.
  const detail: Record<string, number> = {};
  for (const k of [
    "priceToEarningsRatioTTM",
    "priceToSalesRatioTTM",
    "priceToFreeCashFlowRatioTTM",
    "netProfitMarginTTM",
    "grossProfitMarginTTM",
    "debtToEquityRatioTTM",
    "currentRatioTTM",
    "enterpriseValueMultipleTTM",
  ]) {
    const v = Number(r[k] ?? km[k]);
    if (Number.isFinite(v)) detail[k] = v;
  }

  return { composite, label: labelFor(composite), pillars, ratios: detail };
}

/** Fetch live financials for `symbol` and compute its fundamental score. */
export async function getFundamentalScore(symbol: string): Promise<FundamentalScore | null> {
  const [ratios, keyMetrics, growth] = await Promise.all([
    getRatiosTTM(symbol),
    getKeyMetricsTTM(symbol),
    getIncomeGrowth(symbol),
  ]);
  return computeFundamentalScore(ratios, keyMetrics, growth);
}
