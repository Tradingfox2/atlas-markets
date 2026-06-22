import { Router } from "express";
import {
  fmpConfigured, getQuote, getQuotes, getIndexQuotes, getBiggestGainers, getBiggestLosers, getMostActive,
  getDailyCloses, getEarningsCalendar, getIposCalendar,
  getCompanyProfile, getIncomeStatements, getBalanceSheet, getCashFlowStatement,
  getInstitutionalHolders, getAnalystConsensus,
} from "../lib/fmp";
import { getFundamentalScore } from "../lib/scoring";
import { getUserFromAuthHeader, supabaseConfigured, createSupabaseAdmin } from "../lib/supabase";
import { cacheGet, cacheSet, cachePeek } from "../lib/cache";

const router = Router();

const INDEX_SYMBOLS = ["^GSPC", "^IXIC", "^DJI", "^VIX"];

function cleanTicker(raw: unknown): string {
  return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9.]/g, "").slice(0, 10);
}

function isoDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
const DASHBOARD_CACHE_KEY = "dashboard:market";
const DASHBOARD_TTL_MS = 5 * 60 * 1000; // 5 min fresh TTL

// Real market data observed from FMP on 2026-06-21 — used as stale fallback
// when the free-tier daily quota is exhausted. Replaced by live data on next
// successful fetch.
const SEED_DATA = {
  configured: true, stale: true,
  indices: [],
  hot: [
    { symbol: "AREB", name: "American Rebel Holdings, Inc.", price: 0.255, change: 0.125, changePct: 96.15, exchange: "NASDAQ" },
    { symbol: "LNKS", name: "Linkers Industries Limited", price: 2.68, change: 1.08, changePct: 67.5, exchange: "NASDAQ" },
    { symbol: "CAST", name: "FreeCast, Inc. Class A Common Stock", price: 8.07, change: 2.92, changePct: 56.70, exchange: "NASDAQ" },
    { symbol: "BFLY", name: "Butterfly Network, Inc.", price: 8.9, change: 3.19, changePct: 55.87, exchange: "NYSE" },
    { symbol: "CDT",  name: "CDT Equity Inc.", price: 1.02, change: 0.327, changePct: 47.19, exchange: "NASDAQ" },
    { symbol: "APWC", name: "Asia Pacific Wire & Cable Corporation Limited", price: 1.99, change: 0.6, changePct: 43.17, exchange: "NASDAQ" },
  ],
  losers: [
    { symbol: "INLF", name: "INLIF Limited", price: 0.1566, change: -0.2808, changePct: -64.20, exchange: "NASDAQ" },
    { symbol: "SNBR", name: "Sleep Number Corporation", price: 0.2072, change: -0.1828, changePct: -46.87, exchange: "NASDAQ" },
    { symbol: "TNON", name: "Tenon Medical, Inc.", price: 0.35, change: -0.2521, changePct: -41.87, exchange: "NASDAQ" },
    { symbol: "EHGO", name: "Eshallgo Inc. Class A Ordinary Shares", price: 1.8, change: -1.09, changePct: -37.72, exchange: "NASDAQ" },
    { symbol: "YYGH", name: "YY Group Holding Limited", price: 0.0803, change: -0.0486, changePct: -37.70, exchange: "NASDAQ" },
  ],
  active: [],
  watchlist: [
    { symbol: "INLF", name: "INLIF Limited", price: 0.1566, change: -0.2808, changePct: -64.20, exchange: "NASDAQ" },
    { symbol: "SNBR", name: "Sleep Number Corporation", price: 0.2072, change: -0.1828, changePct: -46.87, exchange: "NASDAQ" },
    { symbol: "TNON", name: "Tenon Medical, Inc.", price: 0.35, change: -0.2521, changePct: -41.87, exchange: "NASDAQ" },
    { symbol: "EHGO", name: "Eshallgo Inc. Class A Ordinary Shares", price: 1.8, change: -1.09, changePct: -37.72, exchange: "NASDAQ" },
    { symbol: "YYGH", name: "YY Group Holding Limited", price: 0.0803, change: -0.0486, changePct: -37.70, exchange: "NASDAQ" },
  ],
  watchlistSource: "losers" as const,
  seedTime: new Date("2026-06-21T13:30:00Z").toISOString(),
};
// Pre-populate cache with seed so the UI is always functional
cacheSet(DASHBOARD_CACHE_KEY, SEED_DATA, 0); // TTL=0 means it expires immediately but cachePeek still returns it

router.get("/dashboard", async (req, res) => {
  if (!fmpConfigured()) {
    return res.json({ configured: false, indices: [], hot: [], losers: [], active: [], watchlist: [], watchlistSource: "default" });
  }

  // Return cached fresh data immediately
  const cached = cacheGet<object>(DASHBOARD_CACHE_KEY);
  if (cached) return res.json(cached);

  const [indices, gainers, losers, active] = await Promise.all([
    getIndexQuotes(INDEX_SYMBOLS),
    getBiggestGainers(),
    getBiggestLosers(),
    getMostActive(),
  ]);

  let watchlist: typeof gainers = [];
  let watchlistSource: "user" | "losers" | "default" = "default";

  if (supabaseConfigured()) {
    try {
      const user = await getUserFromAuthHeader(req.headers.authorization);
      if (user) {
        const supabase = createSupabaseAdmin();
        const { data: rows } = await supabase.from("watchlists").select("ticker").eq("user_id", user.id).limit(8);
        const tickers = (rows ?? []).map((x: { ticker: string }) => x.ticker);
        if (tickers.length) {
          watchlist = await getQuotes(tickers);
          watchlistSource = "user";
        }
      }
    } catch { /* fall through */ }
  }

  if (watchlist.length === 0) {
    if (losers.length > 0) {
      watchlist = losers.slice(0, 6);
      watchlistSource = "losers";
    } else if (active.length > 0) {
      watchlist = active.slice(0, 6);
      watchlistSource = "default";
    } else {
      watchlist = gainers.slice(3, 9);
      watchlistSource = "default";
    }
  }

  const payload = { configured: true, indices, hot: gainers.slice(0, 6), losers: losers.slice(0, 6), active, watchlist, watchlistSource, stale: false };

  // Cache if we got real data; if empty (quota hit) fall back to stale snapshot
  if (gainers.length > 0 || losers.length > 0) {
    cacheSet(DASHBOARD_CACHE_KEY, payload, DASHBOARD_TTL_MS);
    return res.json(payload);
  }

  // No fresh data — serve stale snapshot if one exists
  const stale = cachePeek<object>(DASHBOARD_CACHE_KEY);
  if (stale) return res.json({ ...stale, stale: true });

  return res.json(payload);
});

// ─── Quote ───────────────────────────────────────────────────────────────────
router.get("/quote/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });
  const quote = await getQuote(ticker);
  if (!quote) return res.status(404).json({ error: "Ticker not found" });
  return res.json(quote);
});

// ─── Score ───────────────────────────────────────────────────────────────────
router.get("/score/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });
  const score = await getFundamentalScore(ticker);
  if (!score) return res.status(404).json({ error: "No fundamental data" });
  return res.json({ score, history: [] });
});

// ─── Closes ──────────────────────────────────────────────────────────────────
router.get("/closes/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });
  const to = new Date();
  const from = addDays(to, -120);
  const closes = await getDailyCloses(ticker, isoDate(from), isoDate(to));
  return res.json({ closes: closes.map((c) => c.close) });
});

// ─── Analysis (AI) ───────────────────────────────────────────────────────────
router.get("/analysis/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "ANTHROPIC_API_KEY not configured" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });

  try {
    const [quote, score] = await Promise.all([getQuote(ticker), getFundamentalScore(ticker)]);
    const scoreText = score
      ? `Composite: ${score.composite}/100 (${score.label}). Pillars: ${score.pillars.map((p) => `${p.name} ${p.score}`).join(", ")}.`
      : "No fundamental score available.";
    const priceText = quote ? `Current price: $${quote.price.toFixed(2)} (${quote.changePct >= 0 ? "+" : ""}${quote.changePct.toFixed(2)}% today).` : "";

    const prompt = `You are an educational financial analyst. Analyse ${ticker} for a retail investor.

Data: ${priceText} ${scoreText}

Reply with a JSON object with exactly these keys:
- summary: 2-3 sentence overview
- strengths: key strengths in one sentence
- risks: key risks in one sentence
- disclaimer: "Educational only. Not investment advice."

Respond with valid JSON only. No markdown.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-3-haiku-20240307",
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) throw new Error(`Anthropic API error ${response.status}`);
    const data = await response.json() as { content: { text: string }[] };
    const text = data.content[0]?.text ?? "{}";
    const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const result = JSON.parse(cleaned);
    return res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    return res.status(500).json({ error: message });
  }
});

// ─── Watchlist ────────────────────────────────────────────────────────────────
router.get("/watchlist", async (req, res) => {
  if (!supabaseConfigured()) return res.json({ tickers: [] });
  const user = await getUserFromAuthHeader(req.headers.authorization);
  if (!user) return res.json({ tickers: [] });
  const supabase = createSupabaseAdmin();
  const { data } = await supabase.from("watchlists").select("ticker").eq("user_id", user.id).order("created_at", { ascending: false });
  return res.json({ tickers: (data ?? []).map((r: { ticker: string }) => r.ticker) });
});

router.post("/watchlist", async (req, res) => {
  if (!supabaseConfigured()) return res.status(503).json({ error: "Auth not configured" });
  const user = await getUserFromAuthHeader(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Not signed in" });
  const ticker = cleanTicker(req.body?.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  const supabase = createSupabaseAdmin();
  const { error } = await supabase.from("watchlists").insert({ user_id: user.id, ticker });
  if (error && !/duplicate|unique/i.test(error.message)) return res.status(500).json({ error: error.message });
  return res.json({ ok: true, ticker });
});

router.delete("/watchlist", async (req, res) => {
  if (!supabaseConfigured()) return res.status(503).json({ error: "Auth not configured" });
  const user = await getUserFromAuthHeader(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Not signed in" });
  const ticker = cleanTicker(req.query.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  const supabase = createSupabaseAdmin();
  const { error } = await supabase.from("watchlists").delete().eq("user_id", user.id).eq("ticker", ticker);
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ ok: true, ticker });
});

// ─── Discover ─────────────────────────────────────────────────────────────────
router.get("/discover", async (_req, res) => {
  if (!fmpConfigured()) return res.json({ configured: false, items: [], scoredCount: 0 });
  const [gainers, active] = await Promise.all([getBiggestGainers(), getMostActive()]);
  const seen = new Set<string>();
  const candidates = [...gainers.map((q) => ({ quote: q, source: "gainer" as const })), ...active.map((q) => ({ quote: q, source: "active" as const }))]
    .filter(({ quote }) => { if (seen.has(quote.symbol)) return false; seen.add(quote.symbol); return true; })
    .slice(0, 30);

  const scored = await Promise.all(candidates.map(async ({ quote, source }) => {
    const score = await getFundamentalScore(quote.symbol).catch(() => null);
    const label = score ? (score.composite >= 75 ? "Strong" : score.composite >= 60 ? "Good" : score.composite >= 45 ? "Fair" : "Stretched") : null;
    return { quote, source, score: score?.composite ?? null, label };
  }));

  const scoredCount = scored.filter((s) => s.score !== null).length;
  return res.json({ configured: true, items: scored, scoredCount });
});

// ─── Screener ─────────────────────────────────────────────────────────────────
router.get("/screener", async (_req, res) => {
  if (!fmpConfigured()) return res.json({ configured: false, rows: [] });
  const [gainers, active] = await Promise.all([getBiggestGainers(), getMostActive()]);
  const seen = new Set<string>();
  const candidates = [...gainers, ...active].filter((q) => { if (seen.has(q.symbol)) return false; seen.add(q.symbol); return true; }).slice(0, 40);

  const rows = (await Promise.all(candidates.map(async (q) => {
    const score = await getFundamentalScore(q.symbol).catch(() => null);
    if (!score) return null;
    const pe = score.ratios.priceToEarningsRatioTTM ?? null;
    const netMargin = score.ratios.netProfitMarginTTM ?? null;
    return { ticker: q.symbol, name: q.name, price: q.price, changePct: q.changePct, composite: score.composite, label: score.label, pe: Number.isFinite(pe) && pe > 0 ? pe : null, netMargin: Number.isFinite(netMargin) ? netMargin : null };
  }))).filter(Boolean);

  return res.json({ configured: true, rows });
});

// ─── Insights ─────────────────────────────────────────────────────────────────
router.get("/insights", async (_req, res) => {
  if (!fmpConfigured()) return res.json({ configured: false, source: "", rows: [], moat: { snapshots: 0, tickers: 0, since: null } });
  const active = await getMostActive();
  const candidates = active.slice(0, 20);
  const rows = (await Promise.all(candidates.map(async (q) => {
    const score = await getFundamentalScore(q.symbol).catch(() => null);
    if (!score) return null;
    const pillars: Record<string, number> = {};
    for (const p of score.pillars) pillars[p.name] = p.score;
    return { ticker: q.symbol, composite: score.composite, pillars };
  }))).filter(Boolean);

  return res.json({ configured: true, source: "most-active", rows, moat: { snapshots: rows.length, tickers: rows.length, since: null } });
});

// ─── Calendar ─────────────────────────────────────────────────────────────────
router.get("/calendar", async (_req, res) => {
  if (!fmpConfigured()) return res.json({ configured: false, rangeFrom: "", rangeTo: "", earnings: [], ipos: [] });
  const from = new Date();
  const to = addDays(from, 30);
  const [earnings, ipos] = await Promise.all([getEarningsCalendar(isoDate(from), isoDate(to)), getIposCalendar(isoDate(from), isoDate(to))]);
  return res.json({ configured: true, rangeFrom: isoDate(from), rangeTo: isoDate(to), earnings: earnings.slice(0, 50), ipos: ipos.slice(0, 30) });
});

// ─── IPOs ─────────────────────────────────────────────────────────────────────
router.get("/ipos", async (_req, res) => {
  if (!fmpConfigured()) return res.json({ configured: false, ipos: [] });
  const from = new Date();
  const to = addDays(from, 60);
  const ipos = await getIposCalendar(isoDate(from), isoDate(to));
  return res.json({ configured: true, ipos: ipos.slice(0, 40) });
});

// ─── Reviews ─────────────────────────────────────────────────────────────────
router.get("/reviews", async (_req, res) => {
  if (!fmpConfigured()) return res.json({ configured: false, date: isoDate(new Date()), indices: [], activeTotal: 0, activeAdvancing: 0, topGainer: null, mostActiveLeader: null });
  const [indices, gainers, active] = await Promise.all([getIndexQuotes(INDEX_SYMBOLS), getBiggestGainers(), getMostActive()]);
  const activeAdvancing = active.filter((q) => q.changePct > 0).length;
  const topGainer = gainers[0] ?? null;
  const mostActiveLeader = [...active].sort((a, b) => b.changePct - a.changePct)[0] ?? null;
  return res.json({ configured: true, date: isoDate(new Date()), indices, activeTotal: active.length, activeAdvancing, topGainer, mostActiveLeader });
});

// ─── Research ─────────────────────────────────────────────────────────────────
router.get("/research", async (_req, res) => {
  if (!fmpConfigured()) {
    return res.json(getSampleResearchData());
  }
  try {
    const tickers = ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA"];
    const today = new Date();
    const from = addDays(today, -1095);
    const closes = await Promise.all(tickers.map((t) => getDailyCloses(t, isoDate(from), isoDate(today))));

    const assets = tickers.map((ticker, i) => {
      const closeSeries = closes[i];
      const monthlyReturns: number[] = [];
      for (let j = 22; j < closeSeries.length; j += 22) {
        const prev = closeSeries[j - 22]?.close;
        const curr = closeSeries[j]?.close;
        if (prev && curr && prev > 0) monthlyReturns.push((curr - prev) / prev);
      }
      return { ticker, name: ticker, monthlyReturns, benchmark: ticker === "AAPL", price: closeSeries[closeSeries.length - 1]?.close };
    }).filter((a) => a.monthlyReturns.length >= 12);

    if (assets.length < 2) return res.json(getSampleResearchData());

    return res.json({ assets, periodsPerYear: 12, riskFreeAnnual: 0.045, source: "fmp", asOf: isoDate(today) });
  } catch {
    return res.json(getSampleResearchData());
  }
});

function getSampleResearchData() {
  function synth(seed: number, n: number): number[] {
    let s = seed; const out: number[] = [];
    for (let i = 0; i < n; i++) {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      out.push(((s >>> 16) / 65536 - 0.5) * 0.12 + 0.008);
    }
    return out;
  }
  const today = new Date().toISOString().split("T")[0];
  return {
    assets: [
      { ticker: "AAPL", name: "Apple", monthlyReturns: synth(1, 36), benchmark: true },
      { ticker: "MSFT", name: "Microsoft", monthlyReturns: synth(2, 36) },
      { ticker: "GOOGL", name: "Alphabet", monthlyReturns: synth(3, 36) },
      { ticker: "AMZN", name: "Amazon", monthlyReturns: synth(4, 36) },
    ],
    periodsPerYear: 12, riskFreeAnnual: 0.045, source: "sample", asOf: today,
  };
}

// ─── Stripe checkout ─────────────────────────────────────────────────────────
// ─── Company Profile ─────────────────────────────────────────────────────────
router.get("/profile/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });
  const cacheKey = `profile:${ticker}`;
  const cached = cacheGet<object>(cacheKey);
  if (cached) return res.json(cached);
  const profile = await getCompanyProfile(ticker);
  if (!profile) return res.status(404).json({ error: "Profile not found" });
  cacheSet(cacheKey, profile, 60 * 60 * 1000); // 1hr cache
  return res.json(profile);
});

// ─── Financials (income + balance + cashflow bundled) ─────────────────────────
router.get("/financials/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });
  const cacheKey = `financials:${ticker}`;
  const cached = cacheGet<object>(cacheKey);
  if (cached) return res.json(cached);
  const [income, balance, cashflow] = await Promise.all([
    getIncomeStatements(ticker, 4),
    getBalanceSheet(ticker),
    getCashFlowStatement(ticker),
  ]);
  const payload = { income, balance, cashflow };
  if (income.length > 0 || balance || cashflow) {
    cacheSet(cacheKey, payload, 60 * 60 * 1000);
  }
  return res.json(payload);
});

// ─── Institutional Holders ────────────────────────────────────────────────────
router.get("/holders/:ticker", async (req, res) => {
  const ticker = cleanTicker(req.params.ticker);
  if (!ticker) return res.status(400).json({ error: "Invalid ticker" });
  if (!fmpConfigured()) return res.status(503).json({ error: "FMP_API_KEY not configured" });
  const cacheKey = `holders:${ticker}`;
  const cached = cacheGet<object>(cacheKey);
  if (cached) return res.json(cached);
  const [holders, consensus] = await Promise.all([
    getInstitutionalHolders(ticker),
    getAnalystConsensus(ticker),
  ]);
  const payload = { holders, consensus };
  cacheSet(cacheKey, payload, 6 * 60 * 60 * 1000); // 6hr cache
  return res.json(payload);
});

// ─── Macro Intelligence ───────────────────────────────────────────────────────
router.get("/macro", (_req, res) => {
  res.json({
    updatedAt: "2026-06-21T00:00:00Z",
    fedFundsRate: 4.50,
    yields: [
      { label: "1M",  maturity: 0.083, rate: 4.48 },
      { label: "3M",  maturity: 0.25,  rate: 4.42 },
      { label: "6M",  maturity: 0.5,   rate: 4.35 },
      { label: "1Y",  maturity: 1,     rate: 4.22 },
      { label: "2Y",  maturity: 2,     rate: 4.18 },
      { label: "3Y",  maturity: 3,     rate: 4.21 },
      { label: "5Y",  maturity: 5,     rate: 4.26 },
      { label: "7Y",  maturity: 7,     rate: 4.31 },
      { label: "10Y", maturity: 10,    rate: 4.37 },
      { label: "20Y", maturity: 20,    rate: 4.61 },
      { label: "30Y", maturity: 30,    rate: 4.54 },
    ],
    inflation: { cpiYoY: 2.7, corePCE: 2.57, ppiYoY: 2.4 },
    labor: { unemploymentRate: 4.1, nfpLastMonth: 139, participationRate: 62.5 },
    growth: { gdpGrowthAnnualized: 2.1, gdpYoY: 2.3 },
    sentiment: { vix: 17.8, dxy: 100.2, wtiCrude: 71.5, goldUsd: 3285 },
    regime: {
      label: "Late Expansion · Soft Landing Confirmed",
      description: "The Federal Reserve achieved the coveted soft landing. GDP growth is positive but decelerating, inflation is on a clear downward path, and the labor market remains historically tight. The yield curve has emerged from inversion — a classic signal that the recession risk premium is repricing lower. Equity markets are pricing in a Goldilocks scenario: controlled inflation + resilient earnings. Key risks are a re-acceleration of services inflation and any deterioration in credit markets.",
      cyclePct: 78,
    },
    assetClassOutlook: [
      { name: "U.S. Large Cap Equities", signal: "bullish", note: "Earnings growth and multiple expansion supported by AI productivity tailwinds and stable consumer spending. Watch EPS revisions." },
      { name: "Investment Grade Bonds", signal: "bullish", note: "With the Fed on hold and rate cuts priced in, duration offers positive carry and capital appreciation optionality." },
      { name: "High Yield Credit", signal: "neutral", note: "Spreads are tight (~310 bps over Treasuries). Default rates rising modestly. Carry is positive but upside is capped." },
      { name: "International Developed (EAFE)", signal: "neutral", note: "European rate cuts are ahead of the Fed. Valuation discount is attractive but currency and political risk weigh." },
      { name: "Emerging Markets", signal: "neutral", note: "Dollar strength is a headwind. China stimulus remains insufficient. Selective opportunities in India and Mexico." },
      { name: "Commodities (Energy)", signal: "bearish", note: "OPEC+ production policy is fragile. Demand growth decelerating with China slowdown. WTI likely range-bound $65–$80." },
      { name: "Gold", signal: "bullish", note: "Central bank demand + geopolitical risk premium + real rate compression scenario all supportive. Strong $3,200+ floor." },
      { name: "REITs", signal: "neutral", note: "Rate-sensitive but fundamentals are stabilizing. Office still challenged; industrial and data center REITs outperform." },
      { name: "Cash & Short-Term Bonds", signal: "neutral", note: "4%+ yield is competitive. Opportunity cost of holding cash will increase if rate cuts accelerate." },
      { name: "Small Cap Equities", signal: "neutral", note: "Higher floating-rate debt burden is a drag, but cuts would be a significant catalyst. Binary risk/reward." },
    ],
  });
});

router.post("/stripe/checkout", async (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: "Stripe not configured" });
  if (!supabaseConfigured()) return res.status(503).json({ error: "Auth not configured" });
  const user = await getUserFromAuthHeader(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Not signed in" });

  const { tier } = req.body ?? {};
  if (tier !== 2 && tier !== 3) return res.status(400).json({ error: "Invalid tier" });

  const PRICE_BY_TIER: Record<number, string | undefined> = {
    2: process.env.STRIPE_PRICE_TIER2,
    3: process.env.STRIPE_PRICE_TIER3,
  };
  const price = PRICE_BY_TIER[tier];
  if (!price) return res.status(503).json({ error: "Stripe price not configured for this tier" });

  try {
    const Stripe = await import("stripe");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stripe = new Stripe.default(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-05-28.basil" as any });
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: user.id,
      metadata: { supabase_user_id: user.id, tier: String(tier) },
      subscription_data: { metadata: { supabase_user_id: user.id } },
      success_url: `${req.headers.origin ?? ""}/?upgraded=1`,
      cancel_url: `${req.headers.origin ?? ""}/pricing?canceled=1`,
    });
    return res.json({ url: session.url });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Checkout failed" });
  }
});

export default router;
