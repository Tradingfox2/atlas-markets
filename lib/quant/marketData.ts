/**
 * Server-side loader for real market data (Financial Modeling Prep). Fetches
 * ~3y of daily closes per asset, resamples to month-end, and builds aligned
 * monthly return series for the quant toolkit. Falls back to synthetic sample
 * data when FMP_API_KEY is absent or any fetch fails (graceful degradation).
 *
 * Server-only — the FMP key never reaches the browser. Responses are cached via
 * Next's fetch revalidate (6h for history, 60s for quotes).
 */
import type { ResearchAsset, ResearchDataset } from "./types";
import {
  sampleAssets,
  SAMPLE_PERIODS_PER_YEAR,
  SAMPLE_RISK_FREE_ANNUAL,
} from "./sampleData";

const PERIODS_PER_YEAR = 12;
const RISK_FREE_ANNUAL = 0.03;
const MAX_MONTHS = 36;

/** Default research basket — liquid US tickers FMP reliably covers. */
const BASKET: { ticker: string; name: string; benchmark?: boolean }[] = [
  { ticker: "NVDA", name: "NVIDIA" },
  { ticker: "AAPL", name: "Apple" },
  { ticker: "MSFT", name: "Microsoft" },
  { ticker: "SPY", name: "S&P 500 ETF", benchmark: true },
  { ticker: "AGG", name: "US Aggregate Bond ETF" },
];

function sampleDataset(): ResearchDataset {
  return {
    assets: sampleAssets.map((a) => ({
      ticker: a.ticker,
      name: a.name,
      monthlyReturns: a.monthlyReturns,
      benchmark: a.benchmark,
    })),
    periodsPerYear: SAMPLE_PERIODS_PER_YEAR,
    riskFreeAnnual: SAMPLE_RISK_FREE_ANNUAL,
    source: "sample",
    asOf: new Date().toISOString().slice(0, 10),
  };
}

interface HistPoint {
  date: string;
  close: number;
}

async function getJson(url: string, revalidate: number, timeout: number): Promise<unknown | null> {
  try {
    const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(timeout) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Fetch daily closes, trying FMP's newer `stable` API first, then legacy v3.
 * Normalises both shapes to {date, close}[]. Returns null if neither works.
 */
async function fetchHistory(ticker: string, apiKey: string, from: string, to: string): Promise<HistPoint[] | null> {
  // stable: GET /stable/historical-price-eod/light?symbol= → [{ date, price }]
  const stable = await getJson(
    `https://financialmodelingprep.com/stable/historical-price-eod/light?symbol=${ticker}&from=${from}&to=${to}&apikey=${apiKey}`,
    21600,
    8000
  );
  if (Array.isArray(stable) && stable.length >= 24) {
    const pts = stable
      .map((p) => ({ date: String((p as { date?: unknown }).date ?? ""), close: Number((p as { price?: unknown }).price) }))
      .filter((p) => p.date && p.close > 0);
    if (pts.length >= 24) return pts;
  }

  // v3: GET /api/v3/historical-price-full/{t}?serietype=line → { historical: [{ date, close }] }
  const v3 = await getJson(
    `https://financialmodelingprep.com/api/v3/historical-price-full/${ticker}?serietype=line&from=${from}&to=${to}&apikey=${apiKey}`,
    21600,
    8000
  );
  const hist = (v3 as { historical?: unknown })?.historical;
  if (Array.isArray(hist) && hist.length >= 24) {
    const pts = hist
      .map((p) => ({ date: String((p as { date?: unknown }).date ?? ""), close: Number((p as { close?: unknown }).close) }))
      .filter((p) => p.date && p.close > 0);
    if (pts.length >= 24) return pts;
  }

  return null;
}

/** Resample daily closes to month-end and return monthKey (YYYY-MM) → monthly return. */
async function fetchMonthlyReturns(ticker: string, apiKey: string, from: string, to: string): Promise<Map<string, number> | null> {
  const hist = await fetchHistory(ticker, apiKey, from, to);
  if (!hist) return null;

  const asc = [...hist].sort((a, b) => a.date.localeCompare(b.date));
  const monthClose = new Map<string, number>();
  for (const p of asc) monthClose.set(p.date.slice(0, 7), p.close); // last close in month (ascending)

  const months = [...monthClose.keys()].sort();
  const returns = new Map<string, number>();
  for (let i = 1; i < months.length; i++) {
    const prev = monthClose.get(months[i - 1])!;
    const cur = monthClose.get(months[i])!;
    returns.set(months[i], cur / prev - 1);
  }
  return returns;
}

type Quote = { price: number; changePct: number };

function setQuote(out: Map<string, Quote>, sym: unknown, price: number, changePct: number) {
  if (typeof sym === "string" && sym && Number.isFinite(price)) {
    out.set(sym, { price, changePct: Number.isFinite(changePct) ? changePct : 0 });
  }
}

/**
 * Latest quotes. NOTE: FMP's batch-quote endpoint is Premium-gated, so we use the
 * single-symbol stable quote (works on the free/starter plan) for anything the
 * legacy v3 batch doesn't return. Field names differ: v3 `changesPercentage`,
 * stable `changePercentage`. Malformed/NaN entries are skipped so they fall
 * through to the working path.
 */
async function fetchQuotes(tickers: string[], apiKey: string): Promise<Map<string, Quote>> {
  const out = new Map<string, Quote>();

  // Legacy v3 batch (one call) — populates if the key supports it.
  const v3 = await getJson(`https://financialmodelingprep.com/api/v3/quote/${tickers.join(",")}?apikey=${apiKey}`, 60, 6000);
  if (Array.isArray(v3)) {
    for (const q of v3) {
      const o = q as { symbol?: unknown; price?: unknown; changesPercentage?: unknown };
      setQuote(out, o.symbol, Number(o.price), Number(o.changesPercentage));
    }
  }

  // Stable single-symbol quote for anything still missing (free-plan safe).
  await Promise.all(
    tickers
      .filter((t) => !out.has(t))
      .map(async (t) => {
        const data = await getJson(`https://financialmodelingprep.com/stable/quote?symbol=${t}&apikey=${apiKey}`, 60, 6000);
        const q = Array.isArray(data) ? (data[0] as { price?: unknown; changePercentage?: unknown }) : null;
        if (q) setQuote(out, t, Number(q.price), Number(q.changePercentage));
      })
  );

  return out;
}

export async function getResearchDataset(): Promise<ResearchDataset> {
  const apiKey = process.env.FMP_API_KEY;
  if (!apiKey) return sampleDataset();

  try {
    const now = new Date();
    const to = now.toISOString().slice(0, 10);
    const fromDate = new Date(now);
    fromDate.setFullYear(fromDate.getFullYear() - 3);
    const from = fromDate.toISOString().slice(0, 10);

    const perTicker = await Promise.all(
      BASKET.map((b) => fetchMonthlyReturns(b.ticker, apiKey, from, to))
    );
    if (perTicker.some((m) => m === null)) return sampleDataset();
    const maps = perTicker as Map<string, number>[];

    // Align on the months every asset has, so covariance uses matching periods.
    let common = [...maps[0].keys()];
    for (let i = 1; i < maps.length; i++) {
      common = common.filter((m) => maps[i].has(m));
    }
    common.sort();
    if (common.length < 12) return sampleDataset();
    const months = common.slice(-MAX_MONTHS);

    const quotes = await fetchQuotes(BASKET.map((b) => b.ticker), apiKey);

    const assets: ResearchAsset[] = BASKET.map((b, i) => ({
      ticker: b.ticker,
      name: b.name,
      benchmark: b.benchmark,
      monthlyReturns: months.map((m) => maps[i].get(m)!),
      price: quotes.get(b.ticker)?.price,
      changePct: quotes.get(b.ticker)?.changePct,
    }));

    return {
      assets,
      periodsPerYear: PERIODS_PER_YEAR,
      riskFreeAnnual: RISK_FREE_ANNUAL,
      source: "fmp",
      asOf: to,
    };
  } catch {
    return sampleDataset();
  }
}
