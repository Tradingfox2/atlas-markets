import { describe, it, expect } from "vitest";
import {
  cumulativeReturn,
  annualizedReturn,
  annualizedVolatility,
  sharpeRatio,
  sortinoRatio,
  maxDrawdown,
  beta,
} from "./metrics";
import { stdDev } from "./stats";

describe("metrics", () => {
  it("cumulativeReturn compounds", () => {
    expect(cumulativeReturn([0.1, 0.1])).toBeCloseTo(0.21, 10); // 1.1*1.1 - 1
    expect(cumulativeReturn([])).toBe(0);
  });

  it("annualizedReturn is geometric (CAGR)", () => {
    expect(annualizedReturn([0.5], 1)).toBeCloseTo(0.5, 10); // 1 year, +50%
    expect(annualizedReturn([0, 0, 0], 12)).toBeCloseTo(0, 10);
  });

  it("annualizedVolatility scales stdDev by sqrt(periods)", () => {
    const r = [0.01, -0.01, 0.02, -0.02];
    expect(annualizedVolatility(r, 12)).toBeCloseTo(stdDev(r) * Math.sqrt(12), 10);
  });

  it("sharpeRatio returns 0 on zero variance, positive when mean excess > 0", () => {
    expect(sharpeRatio([0.01, 0.01, 0.01], 0, 12)).toBe(0); // sd = 0 guard
    expect(sharpeRatio([0.02, 0.01, 0.03, 0.0], 0, 12)).toBeGreaterThan(0);
  });

  it("sortinoRatio returns 0 when no downside, finite otherwise", () => {
    expect(sortinoRatio([0.01, 0.02, 0.03], 0, 12)).toBe(0); // no negative excess
    expect(Number.isFinite(sortinoRatio([0.03, -0.02, 0.01, -0.01], 0, 12))).toBe(true);
  });

  it("maxDrawdown captures the worst peak-to-trough", () => {
    expect(maxDrawdown([0.1, -0.5, 0.1])).toBeCloseTo(-0.5, 10); // 1.1 → 0.55
    expect(maxDrawdown([0.1, 0.1])).toBe(0); // monotonic up
  });

  it("beta is 1 vs itself and scales with sensitivity", () => {
    expect(beta([1, 2, 3], [1, 2, 3])).toBeCloseTo(1, 10);
    expect(beta([2, 4, 6], [1, 2, 3])).toBeCloseTo(2, 10);
    expect(beta([1, 2, 3], [1, 1, 1])).toBe(0); // zero market variance guard
  });
});
