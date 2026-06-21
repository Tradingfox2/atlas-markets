import { describe, it, expect } from "vitest";
import { mean, variance, stdDev, covariance, correlation, covarianceMatrix, correlationMatrix } from "./stats";

describe("stats", () => {
  it("mean", () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(mean([])).toBe(0);
  });

  it("sample variance (n-1) and stdDev", () => {
    expect(variance([1, 2, 3])).toBeCloseTo(1, 10); // devs² = 1+0+1 = 2, /(3-1) = 1
    expect(stdDev([1, 2, 3])).toBeCloseTo(1, 10);
    expect(variance([5])).toBe(0); // n<2 guard
  });

  it("covariance equals variance for identical series", () => {
    expect(covariance([1, 2, 3], [1, 2, 3])).toBeCloseTo(1, 10);
  });

  it("correlation is +1 / -1 for perfectly (anti)correlated series", () => {
    expect(correlation([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 10);
    expect(correlation([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1, 10);
    expect(correlation([1, 1, 1], [1, 2, 3])).toBe(0); // zero variance guard
  });

  it("matrices are symmetric with unit diagonal", () => {
    const series = [
      [1, 2, 3, 4],
      [2, 1, 4, 3],
    ];
    const cov = covarianceMatrix(series);
    expect(cov[0][1]).toBeCloseTo(cov[1][0], 10);
    const corr = correlationMatrix(series);
    expect(corr[0][0]).toBe(1);
    expect(corr[1][1]).toBe(1);
    expect(corr[0][1]).toBeCloseTo(corr[1][0], 10);
  });
});
