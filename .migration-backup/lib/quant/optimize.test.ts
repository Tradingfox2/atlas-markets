import { describe, it, expect } from "vitest";
import {
  portfolioReturn,
  portfolioVariance,
  portfolioVolatility,
  annualizedMeanVector,
  annualizedCovMatrix,
  simulatePortfolios,
  maxSharpe,
  minVariance,
  type PortfolioPoint,
} from "./optimize";

describe("optimize", () => {
  it("portfolio return/variance/volatility", () => {
    expect(portfolioReturn([0.5, 0.5], [0.1, 0.2])).toBeCloseTo(0.15, 10);
    const cov = [
      [0.04, 0],
      [0, 0.09],
    ];
    expect(portfolioVariance([1, 0], cov)).toBeCloseTo(0.04, 10);
    expect(portfolioVolatility([1, 0], cov)).toBeCloseTo(0.2, 10);
  });

  it("annualisation helpers", () => {
    expect(annualizedMeanVector([[0.01, 0.01, 0.01]], 12)).toEqual([expect.closeTo(0.12, 10)]);
    const cov = annualizedCovMatrix([[1, 2, 3], [1, 2, 3]], 12);
    expect(cov[0][0]).toBeCloseTo(12, 10); // var([1,2,3])=1, ×12
  });

  it("simulatePortfolios is deterministic and produces valid long-only weights", () => {
    const mean = [0.1, 0.15, 0.08];
    const cov = [
      [0.04, 0.01, 0.0],
      [0.01, 0.09, 0.0],
      [0.0, 0.0, 0.02],
    ];
    const a = simulatePortfolios(mean, cov, 0.03, 500, 42);
    const b = simulatePortfolios(mean, cov, 0.03, 500, 42);
    expect(a.length).toBe(500);
    expect(a[0].weights).toEqual(b[0].weights); // same seed → identical
    for (const p of a) {
      const sum = p.weights.reduce((x, y) => x + y, 0);
      expect(sum).toBeCloseTo(1, 6);
      expect(Math.min(...p.weights)).toBeGreaterThanOrEqual(0);
    }
  });

  it("maxSharpe / minVariance pick the right extremes", () => {
    const pts: PortfolioPoint[] = [
      { weights: [1, 0], ret: 0.1, vol: 0.2, sharpe: 0.5 },
      { weights: [0, 1], ret: 0.2, vol: 0.1, sharpe: 1.7 },
      { weights: [0.5, 0.5], ret: 0.15, vol: 0.12, sharpe: 1.0 },
    ];
    expect(maxSharpe(pts).sharpe).toBe(1.7);
    expect(minVariance(pts).vol).toBe(0.1);
  });
});
