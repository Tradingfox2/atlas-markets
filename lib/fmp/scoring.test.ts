import { describe, it, expect } from "vitest";
import { computeFundamentalScore } from "./scoring";

const STRONG = {
  netProfitMarginTTM: 0.3,
  operatingProfitMarginTTM: 0.3,
  grossProfitMarginTTM: 0.7,
  currentRatioTTM: 2.5,
  debtToEquityRatioTTM: 0,
  interestCoverageRatioTTM: 15,
  operatingCashFlowSalesRatioTTM: 0.3,
  freeCashFlowOperatingCashFlowRatioTTM: 1,
  freeCashFlowPerShareTTM: 5,
  priceToEarningsRatioTTM: 8,
  priceToSalesRatioTTM: 1,
  priceToFreeCashFlowRatioTTM: 8,
};

describe("computeFundamentalScore", () => {
  it("returns null when ratios are absent or empty", () => {
    expect(computeFundamentalScore(null, null, null)).toBeNull();
    expect(computeFundamentalScore({}, null, null)).toBeNull(); // no pillar computable
  });

  it("scores a strong, cheap, high-growth company near the top", () => {
    const score = computeFundamentalScore(STRONG, null, { revenueGrowth: 0.3, epsgrowth: 0.3 });
    expect(score).not.toBeNull();
    expect(score!.pillars).toHaveLength(5);
    expect(score!.composite).toBeGreaterThanOrEqual(90);
    expect(score!.label).toBe("Strong");
    const profitability = score!.pillars.find((p) => p.name === "Profitability");
    expect(profitability!.score).toBeGreaterThanOrEqual(90);
  });

  it("penalises an expensive, low-margin company on Valuation", () => {
    const expensive = {
      ...STRONG,
      netProfitMarginTTM: 0.01,
      operatingProfitMarginTTM: 0.01,
      grossProfitMarginTTM: 0.2,
      priceToEarningsRatioTTM: 60,
      priceToSalesRatioTTM: 20,
      priceToFreeCashFlowRatioTTM: 60,
    };
    const score = computeFundamentalScore(expensive, null, { revenueGrowth: 0.05, epsgrowth: 0.05 });
    const valuation = score!.pillars.find((p) => p.name === "Valuation");
    expect(valuation!.score).toBeLessThan(35); // expensive → low valuation pillar
  });

  it("drops the Growth pillar when growth data is missing", () => {
    const score = computeFundamentalScore(STRONG, null, null);
    expect(score!.pillars.find((p) => p.name === "Growth")).toBeUndefined();
    expect(score!.pillars).toHaveLength(4);
  });

  it("surfaces raw ratios for the detail panel", () => {
    const score = computeFundamentalScore(STRONG, null, null);
    expect(score!.ratios.priceToEarningsRatioTTM).toBe(8);
    expect(score!.ratios.netProfitMarginTTM).toBe(0.3);
  });
});
