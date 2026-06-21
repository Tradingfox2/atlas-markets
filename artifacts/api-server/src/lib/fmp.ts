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

export async function getIposCalendar(from: string, to: string): Promise<IpoEvent[]> {
  const data = await fmp<unknown[]>("ipos-calendar", { from, to });
  if (!Array.isArray(data)) return [];
  return data.map((r) => {
    const o = r as Record<string, unknown>;
    return { symbol: String(o.symbol ?? ""), company: String(o.company ?? o.companyName ?? o.symbol ?? ""), date: String(o.date ?? ""), priceRange: o.priceRange ? String(o.priceRange) : null, exchange: o.exchange ? String(o.exchange) : o.exchangeShortName ? String(o.exchangeShortName) : null };
  }).filter((e) => e.symbol || e.company);
}
