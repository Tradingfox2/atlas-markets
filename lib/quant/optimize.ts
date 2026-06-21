/**
 * Markowitz mean-variance optimisation via Monte-Carlo sampling of long-only,
 * fully-invested portfolios. Sampling (vs. a QP solver) keeps this dependency-
 * free and matches the educational positioning — every point on the frontier is
 * a real, feasible portfolio. Annualised inputs are built from return series.
 */
import { mean, covarianceMatrix } from "./stats";

export interface PortfolioPoint {
  weights: number[];
  ret: number; // annualised expected return
  vol: number; // annualised volatility
  sharpe: number;
}

/** Deterministic PRNG (mulberry32) so the frontier is reproducible across renders. */
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Arithmetic annualised mean return per asset (Markowitz convention). */
export function annualizedMeanVector(series: number[][], periodsPerYear: number): number[] {
  return series.map((s) => mean(s) * periodsPerYear);
}

/** Annualised covariance matrix. */
export function annualizedCovMatrix(series: number[][], periodsPerYear: number): number[][] {
  return covarianceMatrix(series).map((row) => row.map((v) => v * periodsPerYear));
}

export function portfolioReturn(weights: number[], meanReturns: number[]): number {
  return weights.reduce((s, w, i) => s + w * meanReturns[i], 0);
}

export function portfolioVariance(weights: number[], cov: number[][]): number {
  let v = 0;
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < weights.length; j++) {
      v += weights[i] * weights[j] * cov[i][j];
    }
  }
  return v;
}

export function portfolioVolatility(weights: number[], cov: number[][]): number {
  return Math.sqrt(Math.max(0, portfolioVariance(weights, cov)));
}

/**
 * Sample `samples` long-only portfolios. Weights are drawn ~Dirichlet(1) by
 * normalising exponential variates, giving a uniform spread over the simplex.
 */
export function simulatePortfolios(
  meanReturns: number[],
  cov: number[][],
  riskFreeAnnual: number,
  samples = 4000,
  seed = 42
): PortfolioPoint[] {
  const rand = mulberry32(seed);
  const k = meanReturns.length;
  const points: PortfolioPoint[] = [];
  for (let s = 0; s < samples; s++) {
    const raw = new Array<number>(k);
    let sum = 0;
    for (let i = 0; i < k; i++) {
      const e = -Math.log(1 - rand()); // Exp(1)
      raw[i] = e;
      sum += e;
    }
    const w = raw.map((x) => x / (sum || 1));
    const ret = portfolioReturn(w, meanReturns);
    const vol = portfolioVolatility(w, cov);
    const sharpe = vol === 0 ? 0 : (ret - riskFreeAnnual) / vol;
    points.push({ weights: w, ret, vol, sharpe });
  }
  return points;
}

export function maxSharpe(points: PortfolioPoint[]): PortfolioPoint {
  return points.reduce((best, p) => (p.sharpe > best.sharpe ? p : best));
}

export function minVariance(points: PortfolioPoint[]): PortfolioPoint {
  return points.reduce((best, p) => (p.vol < best.vol ? p : best));
}
