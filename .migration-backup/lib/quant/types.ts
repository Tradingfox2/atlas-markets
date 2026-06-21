/** Serializable shapes shared between the server data loader and the client page. */

export interface ResearchAsset {
  ticker: string;
  name: string;
  /** Per-period (monthly) simple returns, aligned across the basket. */
  monthlyReturns: number[];
  benchmark?: boolean;
  /** Latest quote (live-ish), present only when sourced from FMP. */
  price?: number;
  changePct?: number;
}

export interface ResearchDataset {
  assets: ResearchAsset[];
  periodsPerYear: number;
  riskFreeAnnual: number;
  source: "fmp" | "sample";
  /** ISO date the data was assembled. */
  asOf: string;
}
