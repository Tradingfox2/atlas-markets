const BASE = "https://financialmodelingprep.com/stable";

function apiKey(): string | undefined {
  return process.env.FMP_API_KEY;
}

export function fmpConfigured(): boolean {
  return !!apiKey();
}

async function fmp<T>(path: string, params: Record<string, string | number>): Promise<T | null> {
  const k = apiKey();
  if (!k) return null;
  const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([a, b]) => [a, String(b)])), apikey: k });
  const url = `${BASE}/${path}?${qs.toString()}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const json = await res.json();
        // FMP returns HTTP 200 with an error object for plan-restricted endpoints
        if (json && typeof json === "object" && !Array.isArray(json) && ("Error Message" in json || "error" in json)) {
          return null;
        }
        return json as T;
      }
      if (res.status === 429 || res.status >= 500) {
        if (attempt === 0) { await new Promise((r) => setTimeout(r, 1000)); continue; }
      }
      return null;
    } catch {
      if (attempt === 0) { await new Promise((r) => setTimeout(r, 1000)); continue; }
      return null;
    }
  }
  return null;
}

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  marketCap?: number;
  exchange?: string;
}

function normalizeQuote(raw: Record<string, unknown>): Quote | null {
  const symbol = typeof raw.symbol === "string" ? raw.symbol : null;
  const price = Number(raw.price);
  if (!symbol || !Number.isFinite(price)) return null;
  const pct = Number(raw.changePercentage ?? raw.changesPercentage);
  return {
    symbol,
    name: typeof raw.name === "string" ? raw.name : symbol,
    price,
    change: Number(raw.change) || 0,
    changePct: Number.isFinite(pct) ? pct : 0,
    marketCap: Number(raw.marketCap) || undefined,
    exchange: typeof raw.exchange === "string" ? raw.exchange : undefined,
  };
}

export async function getQuote(symbol: string): Promise<Quote | null> {
  const data = await fmp<unknown[]>("quote", { symbol });
  const raw = Array.isArray(data) ? (data[0] as Record<string, unknown>) : null;
  return raw ? normalizeQuote(raw) : null;
}

export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  const results = await Promise.all(symbols.map((s) => getQuote(s)));
  return results.filter((q): q is Quote => q !== null);
}

export async function getIndexQuote(symbol: string): Promise<Quote | null> {
  const data = await fmp<unknown[]>("index-quote", { symbol });
  const raw = Array.isArray(data) ? (data[0] as Record<string, unknown>) : null;
  return raw ? normalizeQuote(raw) : null;
}

export async function getIndexQuotes(symbols: string[]): Promise<Quote[]> {
  const results = await Promise.all(symbols.map((s) => getIndexQuote(s)));
  return results.filter((q): q is Quote => q !== null);
}

export async function getBiggestGainers(): Promise<Quote[]> {
  const data = await fmp<unknown[]>("biggest-gainers", {});
  if (!Array.isArray(data)) return [];
  return data.map((r) => normalizeQuote(r as Record<string, unknown>)).filter((q): q is Quote => q !== null);
}

export async function getBiggestLosers(): Promise<Quote[]> {
  const data = await fmp<unknown[]>("biggest-losers", {});
  if (!Array.isArray(data)) return [];
  return data.map((r) => normalizeQuote(r as Record<string, unknown>)).filter((q): q is Quote => q !== null);
}

export async function getMostActive(): Promise<Quote[]> {
  const data = await fmp<unknown[]>("most-active", {});
  if (!Array.isArray(data)) return [];
  return data.map((r) => normalizeQuote(r as Record<string, unknown>)).filter((q): q is Quote => q !== null);
}

export async function getRatiosTTM(symbol: string): Promise<Record<string, number> | null> {
  const data = await fmp<unknown[]>("ratios-ttm", { symbol });
  return Array.isArray(data) && data[0] ? (data[0] as Record<string, number>) : null;
}

export async function getKeyMetricsTTM(symbol: string): Promise<Record<string, number> | null> {
  const data = await fmp<unknown[]>("key-metrics-ttm", { symbol });
  return Array.isArray(data) && data[0] ? (data[0] as Record<string, number>) : null;
}

export async function getIncomeGrowth(symbol: string): Promise<Record<string, number> | null> {
  const data = await fmp<unknown[]>("income-statement-growth", { symbol, limit: 1 });
  return Array.isArray(data) && data[0] ? (data[0] as Record<string, number>) : null;
}

export interface ClosePoint { date: string; close: number; }

export async function getDailyCloses(symbol: string, from: string, to: string): Promise<ClosePoint[]> {
  const data = await fmp<unknown[]>("historical-price-eod/light", { symbol, from, to });
  if (!Array.isArray(data)) return [];
  return data
    .map((p) => { const o = p as { date?: unknown; price?: unknown; close?: unknown }; return { date: String(o.date ?? ""), close: Number(o.price ?? o.close) }; })
    .filter((p) => p.date && Number.isFinite(p.close) && p.close > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface EarningsEvent { symbol: string; date: string; epsEstimated: number | null; revenueEstimated: number | null; }

export async function getEarningsCalendar(from: string, to: string): Promise<EarningsEvent[]> {
  const data = await fmp<unknown[]>("earnings-calendar", { from, to });
  if (!Array.isArray(data)) return [];
  return data.map((r) => {
    const o = r as Record<string, unknown>;
    return { symbol: String(o.symbol ?? ""), date: String(o.date ?? ""), epsEstimated: o.epsEstimated == null ? null : Number(o.epsEstimated), revenueEstimated: o.revenueEstimated == null ? null : Number(o.revenueEstimated) };
  }).filter((e) => e.symbol);
}

export interface IpoEvent { symbol: string; company: string; date: string; priceRange: string | null; exchange: string | null; }

// ─── Company Profile ─────────────────────────────────────────────────────────

export interface CompanyProfile {
  symbol: string;
  name: string;
  description: string;
  sector: string;
  industry: string;
  ceo: string;
  fullTimeEmployees: string;
  ipoDate: string;
  address: string;
  city: string;
  state: string;
  country: string;
  website: string;
  exchange: string;
  marketCap: number;
  beta: number;
  price: number;
  volAvg: number;
  lastDiv: number;
  range: string;
  mktCapFormatted?: string;
}

export async function getCompanyProfile(symbol: string): Promise<CompanyProfile | null> {
  const data = await fmp<unknown[]>("profile", { symbol });
  if (!Array.isArray(data) || !data[0]) return null;
  const r = data[0] as Record<string, unknown>;
  return {
    symbol: String(r.symbol ?? symbol),
    name: String(r.companyName ?? r.name ?? symbol),
    description: String(r.description ?? ""),
    sector: String(r.sector ?? ""),
    industry: String(r.industry ?? ""),
    ceo: String(r.ceo ?? ""),
    fullTimeEmployees: String(r.fullTimeEmployees ?? ""),
    ipoDate: String(r.ipoDate ?? ""),
    address: String(r.address ?? ""),
    city: String(r.city ?? ""),
    state: String(r.state ?? ""),
    country: String(r.country ?? ""),
    website: String(r.website ?? ""),
    exchange: String(r.exchangeShortName ?? r.exchange ?? ""),
    marketCap: Number(r.mktCap) || 0,
    beta: Number(r.beta) || 0,
    price: Number(r.price) || 0,
    volAvg: Number(r.volAvg) || 0,
    lastDiv: Number(r.lastDiv) || 0,
    range: String(r.range ?? ""),
  };
}

// ─── Income Statement ─────────────────────────────────────────────────────────

export interface IncomeStatement {
  date: string;
  period: string;
  revenue: number;
  grossProfit: number;
  operatingIncome: number;
  netIncome: number;
  eps: number;
  ebitda: number;
  grossProfitRatio: number;
  netIncomeRatio: number;
}

export async function getIncomeStatements(symbol: string, limit = 4): Promise<IncomeStatement[]> {
  const data = await fmp<unknown[]>("income-statement", { symbol, limit, period: "annual" });
  if (!Array.isArray(data)) return [];
  return data.map((r) => {
    const o = r as Record<string, unknown>;
    return {
      date: String(o.date ?? ""),
      period: String(o.period ?? ""),
      revenue: Number(o.revenue) || 0,
      grossProfit: Number(o.grossProfit) || 0,
      operatingIncome: Number(o.operatingIncome) || 0,
      netIncome: Number(o.netIncome) || 0,
      eps: Number(o.eps) || 0,
      ebitda: Number(o.ebitda) || 0,
      grossProfitRatio: Number(o.grossProfitRatio) || 0,
      netIncomeRatio: Number(o.netIncomeRatio) || 0,
    };
  });
}

// ─── Balance Sheet ───────────────────────────────────────────────────────────

export interface BalanceSheet {
  date: string;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  cashAndCashEquivalents: number;
  shortTermInvestments: number;
  totalDebt: number;
  netDebt: number;
  bookValuePerShare: number;
}

export async function getBalanceSheet(symbol: string): Promise<BalanceSheet | null> {
  const data = await fmp<unknown[]>("balance-sheet-statement", { symbol, limit: 1 });
  if (!Array.isArray(data) || !data[0]) return null;
  const o = data[0] as Record<string, unknown>;
  return {
    date: String(o.date ?? ""),
    totalAssets: Number(o.totalAssets) || 0,
    totalLiabilities: Number(o.totalLiabilities) || 0,
    totalEquity: Number(o.totalStockholdersEquity ?? o.totalEquity) || 0,
    cashAndCashEquivalents: Number(o.cashAndCashEquivalents) || 0,
    shortTermInvestments: Number(o.shortTermInvestments) || 0,
    totalDebt: Number(o.totalDebt) || 0,
    netDebt: Number(o.netDebt) || 0,
    bookValuePerShare: Number(o.bookValuePerShare) || 0,
  };
}

// ─── Cash Flow ───────────────────────────────────────────────────────────────

export interface CashFlowStatement {
  date: string;
  operatingCashFlow: number;
  capitalExpenditure: number;
  freeCashFlow: number;
  dividendsPaid: number;
  stockRepurchase: number;
}

export async function getCashFlowStatement(symbol: string): Promise<CashFlowStatement | null> {
  const data = await fmp<unknown[]>("cash-flow-statement", { symbol, limit: 1 });
  if (!Array.isArray(data) || !data[0]) return null;
  const o = data[0] as Record<string, unknown>;
  const opCF = Number(o.operatingCashFlow) || 0;
  const capex = Math.abs(Number(o.capitalExpenditure) || 0);
  return {
    date: String(o.date ?? ""),
    operatingCashFlow: opCF,
    capitalExpenditure: capex,
    freeCashFlow: Number(o.freeCashFlow) || opCF - capex,
    dividendsPaid: Math.abs(Number(o.dividendsPaid) || 0),
    stockRepurchase: Math.abs(Number(o.commonStockRepurchased) || 0),
  };
}

// ─── Institutional Holders ────────────────────────────────────────────────────

export interface InstitutionalHolder {
  holder: string;
  shares: number;
  change: number;
  dateReported: string;
}

export async function getInstitutionalHolders(symbol: string): Promise<InstitutionalHolder[]> {
  const data = await fmp<unknown[]>("institutional-ownership/list", { symbol });
  if (!Array.isArray(data)) return [];
  return data.slice(0, 10).map((r) => {
    const o = r as Record<string, unknown>;
    return {
      holder: String(o.holderName ?? o.holder ?? ""),
      shares: Number(o.shares) || 0,
      change: Number(o.change) || 0,
      dateReported: String(o.dateReported ?? ""),
    };
  }).filter((h) => h.holder);
}

// ─── Analyst Price Targets ────────────────────────────────────────────────────

export interface AnalystConsensus {
  targetHigh: number;
  targetLow: number;
  targetMean: number;
  targetMedian: number;
  strongBuy: number;
  buy: number;
  hold: number;
  sell: number;
  strongSell: number;
}

export async function getAnalystConsensus(symbol: string): Promise<AnalystConsensus | null> {
  const data = await fmp<unknown>("price-target-consensus", { symbol });
  if (!data || typeof data !== "object") return null;
  const o = data as Record<string, unknown>;
  return {
    targetHigh: Number(o.targetHigh) || 0,
    targetLow: Number(o.targetLow) || 0,
    targetMean: Number(o.targetMean ?? o.targetConsensus) || 0,
    targetMedian: Number(o.targetMedian) || 0,
    strongBuy: Number(o.strongBuy) || 0,
    buy: Number(o.buy) || 0,
    hold: Number(o.hold) || 0,
    sell: Number(o.sell) || 0,
    strongSell: Number(o.strongSell) || 0,
  };
}

export async function getIposCalendar(from: string, to: string): Promise<IpoEvent[]> {
  const data = await fmp<unknown[]>("ipos-calendar", { from, to });
  if (!Array.isArray(data)) return [];
  return data.map((r) => {
    const o = r as Record<string, unknown>;
    return { symbol: String(o.symbol ?? ""), company: String(o.company ?? o.companyName ?? o.symbol ?? ""), date: String(o.date ?? ""), priceRange: o.priceRange ? String(o.priceRange) : null, exchange: o.exchange ? String(o.exchange) : o.exchangeShortName ? String(o.exchangeShortName) : null };
  }).filter((e) => e.symbol || e.company);
}
