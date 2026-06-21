/**
 * Risk / performance metrics. Inputs are per-period simple returns; pass
 * `periodsPerYear` (12 for monthly, 252 for daily) to annualise.
 * Risk-free rates are given as ANNUAL rates.
 */
import { mean, stdDev, variance, covariance } from "./stats";

/** Total compounded return over the whole series, e.g. 0.42 = +42%. */
export function cumulativeReturn(returns: number[]): number {
  return returns.reduce((acc, r) => acc * (1 + r), 1) - 1;
}

/** Geometric (CAGR) annualised return. */
export function annualizedReturn(returns: number[], periodsPerYear: number): number {
  if (returns.length === 0) return 0;
  const growth = returns.reduce((acc, r) => acc * (1 + r), 1);
  const years = returns.length / periodsPerYear;
  if (years <= 0 || growth <= 0) return 0;
  return growth ** (1 / years) - 1;
}

export function annualizedVolatility(returns: number[], periodsPerYear: number): number {
  return stdDev(returns) * Math.sqrt(periodsPerYear);
}

/** Annualised Sharpe ratio using excess returns over the per-period risk-free. */
export function sharpeRatio(returns: number[], riskFreeAnnual: number, periodsPerYear: number): number {
  const rf = riskFreeAnnual / periodsPerYear;
  const excess = returns.map((r) => r - rf);
  const sd = stdDev(excess);
  if (sd === 0) return 0;
  return (mean(excess) / sd) * Math.sqrt(periodsPerYear);
}

/** Annualised Sortino ratio (downside deviation of excess returns). */
export function sortinoRatio(returns: number[], riskFreeAnnual: number, periodsPerYear: number): number {
  const rf = riskFreeAnnual / periodsPerYear;
  const excess = returns.map((r) => r - rf);
  const downside = excess.filter((r) => r < 0);
  if (downside.length === 0) return 0;
  const dd = Math.sqrt(downside.reduce((a, b) => a + b * b, 0) / downside.length);
  if (dd === 0) return 0;
  return (mean(excess) / dd) * Math.sqrt(periodsPerYear);
}

/** Maximum drawdown of the equity curve, as a negative fraction (e.g. -0.23). */
export function maxDrawdown(returns: number[]): number {
  let peak = 1;
  let equity = 1;
  let maxDD = 0;
  for (const r of returns) {
    equity *= 1 + r;
    if (equity > peak) peak = equity;
    const dd = equity / peak - 1;
    if (dd < maxDD) maxDD = dd;
  }
  return maxDD;
}

/** CAPM beta of an asset vs a market/benchmark return series. */
export function beta(assetReturns: number[], marketReturns: number[]): number {
  const varM = variance(marketReturns);
  if (varM === 0) return 0;
  return covariance(assetReturns, marketReturns) / varM;
}
