# Atlas Markets — Quant & Portfolio-Manager Research Toolkit Roadmap

> **Status:** Planning document. Nothing here is built yet except the in-flight
> `lib/quant/` core (stats, metrics, optimize) and a Pro-gated `/research` page.
> This roadmap is designed to **build on that core, not duplicate it**.
>
> **Audience:** quants and portfolio managers who want auditable, impersonal,
> educational research tooling inside the existing Atlas Markets app.

---

## 0. Grounding: what already exists (do not re-invent)

Verified against the repo on 2026-06-18.

| Concern | Where it lives today | Reuse for quant features |
|---|---|---|
| Next.js version | `next@16.2.9`, App Router, React 19, Tailwind v4, TS | All new routes/components follow this. |
| **Breaking-changes rule** | `AGENTS.md` / `CLAUDE.md` | **"This is NOT the Next.js you know."** Read `node_modules/next/dist/docs/` (`01-app/03-api-reference`) before writing any route/config. |
| Middleware | **`proxy.ts`** (renamed from `middleware.ts`), exports `proxy()` + `config.matcher` | Refreshes Supabase session; no-ops without keys. New routes inherit this. |
| Server auth & tier | `lib/auth.ts` → `getAuthContext()` returns `{ userId, tier }` from the **Supabase session** (trusted, RLS-protected `profiles.tier`) | **Every** quant API route must gate on this, never on a client header or `TierContext`. |
| Client tier (display only) | `context/TierContext.tsx` (`useTier()`), defaults to 1 | UI gating / blur teasers only. **Never trust for access control.** |
| Rate limit + cost ceiling | `lib/rateLimit.ts` → `consumeAnalysisCredit(identity, tier)`; daily caps `{1:5, 2:100, 3:1000}` + global monthly ceiling | Reuse the same pattern for any **Claude-backed** quant endpoint. Pure-TS compute endpoints need a *separate, cheaper* limiter (see §9). |
| Result cache | `lib/analysisCache.ts` → `getCached`/`setCached` (Redis or in-mem, 24h TTL) | Cache backtests, factor panels, optimizer outputs keyed by a hash of inputs. |
| Redis | `lib/redis.ts` (Upstash, optional) | Same graceful-degradation contract. |
| AI agent | `lib/atlasAgent.ts` (`@anthropic-ai/sdk@0.104`, `claude-haiku-4-5`, tool loop, impersonal system prompt) | Extend with **read-only** quant tools so Claude *explains* computed numbers. |
| Market data | FMP (`financialmodelingprep.com/api/v3`) + MarketAux, **server-side only**, `AbortSignal.timeout`, graceful fallback when key absent | All quant data fetching follows this exact shape. See `app/api/quote/[ticker]/route.ts`. |
| Scores model | 5 pillars (Profitability, Growth, Financial Health, Cash Generation, Valuation) + 6-factor quant (Quality, Momentum, Growth, Value, Low Vol, Size) — see `lib/mockData.ts` (`nvda.pillars`, `nvda.quant`) and `RESEARCH.md §2` | Quant features consume these as inputs, not replacements. |
| Persistence | Supabase: `profiles`, `watchlists`, `pillar_scores` (daily time series, RLS read-all, service-role write) — `supabase/migrations/0001_atlas_init.sql` | `pillar_scores` is the **data moat** and the natural panel source for backtests/factors. |
| Compliance UI | `components/ui/Disclaimer.tsx` (`standing` + AI Act `ai` variants) | Render on every quant screen. |
| Regulatory bright line | `RESEARCH.md §6 (lines 621–632)` — MiFID II + *Lowe v. SEC* **publisher's exclusion** | **Permanent product policy.** No output may tell *a user* what *they* should buy/sell/hold. See §8. |

### Assumed shape of the in-flight `lib/quant/` (design contract)

This roadmap assumes the core lands as pure, dependency-free, deterministic TS:

```
lib/quant/
  stats.ts      // mean, std, variance, covariance, corr, percentile, zScore, winsorize, ewma
  metrics.ts    // returns (simple/log), cumReturn, cagr, vol(annualized), sharpe, sortino,
                //   maxDrawdown, calmar, beta, alpha, trackingError, informationRatio
  optimize.ts   // meanVariance (Markowitz) first slice, covarianceMatrix, projectToSimplex
  types.ts      // PriceSeries, ReturnSeries, Weights, Holding, FactorPanel, etc.
```

Everything below imports from here. If a primitive is missing, **add it to the
core**, do not re-implement it in a feature module. All modules are pure
functions (no I/O) so they are unit-testable and run identically on server and
(if ever needed) client.

### Shared infrastructure to add once (prerequisites for §1–§7)

These are referenced repeatedly; build them first.

- **`lib/quant/data/prices.ts`** — server-side historical price loader.
  FMP `GET /api/v3/historical-price-full/{ticker}?from=&to=&apikey=` →
  normalized `PriceSeries` (date-ascending, adjusted close). Caches per
  `(ticker, from, to)` via `analysisCache`. Returns a typed "unavailable"
  sentinel (not a throw) when `FMP_API_KEY` is absent so callers degrade.
- **`lib/quant/data/fundamentals.ts`** — batched ratios / income / balance /
  cashflow loaders (reuse the endpoint pattern already in `atlasAgent.ts`).
- **`lib/quant/data/panel.ts`** — assembles an aligned cross-sectional **panel**
  (dates × tickers) for prices and fundamentals; the common input to factors,
  backtests, risk, and attribution.
- **`lib/quant/quota.ts`** — a *compute* limiter distinct from the AI limiter:
  pure-TS endpoints are cheap, so cap by **data-provider calls** and CPU, not
  Anthropic spend. Daily caps e.g. `{1:0, 2:50, 3:1000}` heavy jobs/day.
- **`app/research/`** — the Pro-gated hub. `app/research/page.tsx` is a server
  component that calls `getAuthContext()`; if `tier < 3` it renders an upsell
  teaser (reuse the blurred-teaser pattern from `RESEARCH.md §6.6`), else the
  client workbench. Every sub-tool is a tab/section here.

**Route conventions (Next 16, verify in docs before coding):** route handlers
under `app/api/research/**/route.ts`; dynamic params are a **Promise**
(`{ params }: { params: Promise<{...}> }`) — already the pattern in this repo;
use `NextResponse.json`; opt into caching with `next: { revalidate }` for pure
GETs and `analysisCache` for derived results.

---

## 1. Backtesting Engine

**Purpose.** Let a quant test a rules-based strategy or a factor tilt over
history with honest, cost-aware, out-of-sample discipline — the thing
`RESEARCH.md §4 (line 279)` flags most retail tools fail (survivorship bias).

**Methodology / formulas.**
- Vectorized event loop over an aligned panel: at each rebalance date `t`,
  compute target weights `wₜ` from a signal function; hold to `t+1`.
- Gross period return: `r_p,t = Σᵢ wᵢ,ₜ · rᵢ,ₜ₊₁`.
- **Transaction costs**: turnover `TOₜ = Σᵢ |wᵢ,ₜ − wᵢ,ₜ⁻|`; cost
  `= TOₜ · (commission_bps + spread_bps/2)/1e4`. **Slippage** as a per-trade
  bps impact optionally scaled by participation.
- Net equity curve: `Eₜ = Eₜ₋₁ · (1 + r_p,t − costₜ)`.
- Report from `lib/quant/metrics.ts`: CAGR, annualized vol, Sharpe, Sortino,
  max drawdown, Calmar, hit rate, turnover, **net vs gross**.
- **OOS discipline (mandatory, not optional UI):** split into
  in-sample / out-of-sample by date; signal parameters may only be chosen on IS;
  OOS metrics are reported separately and labeled. Optional walk-forward:
  rolling IS-train → OOS-test windows. Surface a **deflated Sharpe / multiple-
  testing caveat** in the output text (ties to `RESEARCH.md §2.4` factor-zoo).

**Required data + source.**
- Adjusted historical prices → FMP `historical-price-full` via
  `lib/quant/data/prices.ts`.
- For fundamental-rules strategies: point-in-time-*ish* fundamentals via
  `fundamentals.ts` (note the look-ahead caveat; FMP is not fully PIT — surface
  this limitation in the report, per auditability principle `RESEARCH.md §6.7`).
- Survivorship: document that the free FMP universe excludes delisted names;
  flag as a known bias rather than silently ignoring it.

**File-level plan.**
- `lib/quant/backtest/engine.ts` — pure `runBacktest(panel, strategy, config)`.
- `lib/quant/backtest/costs.ts` — turnover, commission, slippage models.
- `lib/quant/backtest/strategies.ts` — composable signal builders (e.g.
  `factorTilt`, `thresholdRules`) that map a panel slice → weights.
- `app/api/research/backtest/route.ts` — `POST` (config in body), tier-gated,
  `consume`s a compute credit, caches by input hash.
- `app/research/(tools)/backtest/BacktestPanel.tsx` — client UI: equity curve,
  drawdown chart, IS/OOS metric cards, turnover/cost breakdown.
- Wire into `app/research/page.tsx` tab nav.

**Tier gating.** Pro (3) only. Plus (2) sees a static demo result + upsell.

**Effort.** **L — ~8–10 dev-days.** Engine 3d, costs/strategies 2d, route+cache 1d, UI/charts 3d.

---

## 2. Factor / Signal Research

**Purpose.** Compute Value / Quality / Momentum / Low-Vol exposures, attribute
returns to them, and tie everything to the **existing 6-factor model** in
`mockData.nvda.quant`. `RESEARCH.md §2.4` is explicit: use the robust core
(Value, Quality, Momentum survive replication; Size/standalone-Growth are weak —
keep them but disclose weights).

**Methodology / formulas.**
- **Factor construction** (cross-sectional z-scores via `stats.zScore`,
  winsorized):
  - *Value*: EV/EBITDA, forward P/E, P/FCF, EV/Sales → percentile-rank vs
    sector (matches `RESEARCH.md §2.5` valuation-pillar method); composite =
    mean of −z (cheap = high).
  - *Quality*: gross profitability (Novy-Marx), ROIC, accruals, leverage.
  - *Momentum*: 12-1 month total return (skip most recent month).
  - *Low Vol*: −1 × trailing 12m realized vol (or beta).
- **Exposures**: a holding's factor exposure = its standardized score on each
  factor; portfolio exposure = weighted average.
- **Attribution (returns-based)**: regress portfolio excess returns on factor-
  mimicking return series: `r_p = α + Σ βₖ·Fₖ + ε`; report `βₖ` (exposures),
  factor contribution `βₖ·E[Fₖ]`, and `α`. Use OLS implemented in
  `lib/quant/stats.ts` (normal equations / small QR).
- **Tie-in**: render the same six factor names/scale (0–100) as
  `mockData.nvda.quant` so the research view and the asset page agree; the asset
  page shows the *number*, `/research` shows the *drivers and the regression*
  (progressive disclosure, `RESEARCH.md §2.7`).

**Required data + source.**
- Fundamentals (ratios-ttm, income, balance) → FMP, `fundamentals.ts`.
- Prices for momentum/vol → `prices.ts`.
- Sector tags for peer-relative ranking → FMP `profile` endpoint.
- Reuse stored `pillar_scores` where a pillar already encodes a factor view.

**File-level plan.**
- `lib/quant/factors/definitions.ts` — one pure function per factor.
- `lib/quant/factors/exposures.ts` — portfolio/holding exposures.
- `lib/quant/factors/attribution.ts` — returns-based regression + contributions.
- `app/api/research/factors/route.ts` — `GET ?tickers=` exposures; `POST` for
  portfolio attribution. Tier-gated, cached.
- `app/research/(tools)/factors/FactorPanel.tsx` — radar/heatmap of exposures,
  attribution waterfall, α/β table; reuse `components/ui/ScoreGauge`,`PillarBar`.

**Tier gating.** Exposures (single name) → **Plus (2)** (matches the existing
"6-factor quant" Plus entitlement, `RESEARCH.md §6.5`). Portfolio attribution →
**Pro (3)**.

**Effort.** **L — ~7–9 dev-days.** Definitions 3d, attribution/regression 2d, route 1d, UI 3d.

---

## 3. Screeners (fundamentals + pillar/quant scores + forensic flags)

**Purpose.** Rules over fundamentals and Atlas's own 5-pillar / 6-factor scores,
with **forensic gates** (Beneish M-Score, Altman Z-Score) surfaced as warnings —
the differentiator called out in `RESEARCH.md §2.3 (lines 65–69)`.

**Methodology / formulas.**
- **Rule engine**: list of predicates `{field, op, value}` combined AND/OR over
  a panel row (fundamentals, pillar scores, factor z-scores).
- **Altman Z** (manufacturing form): `Z = 1.2·X₁ + 1.4·X₂ + 3.3·X₃ + 0.6·X₄ +
  1.0·X₅` where X₁=WC/TA, X₂=RE/TA, X₃=EBIT/TA, X₄=MktCapEquity/TotalLiab,
  X₅=Sales/TA. Zones: `<1.81` distress, `1.81–2.99` grey, `>2.99` safe. (Provide
  Z″ variant for non-manufacturers.)
- **Beneish M-Score** (8 vars: DSRI, GMI, AQI, SGI, DEPI, SGAI, LVGI, TATA):
  `M = −4.84 + 0.92·DSRI + 0.528·GMI + 0.404·AQI + 0.892·SGI + 0.115·DEPI −
  0.172·SGAI + 4.679·TATA − 0.327·LVGI`; `M > −1.78` ⇒ likely manipulator →
  **red-flag gate** displayed regardless of pillar scores (`RESEARCH.md §2.3`).

**Required data + source.**
- Two years of income/balance/cashflow → FMP (`income-statement`,
  `balance-sheet-statement`, `cash-flow-statement`, `limit=2`).
- Market cap / price → FMP quote.
- Pillar + composite scores → `pillar_scores` table (Supabase).

**File-level plan.**
- `lib/quant/forensic/altman.ts`, `lib/quant/forensic/beneish.ts` — pure, each
  returns score + zone/flag + the component inputs (auditability).
- `lib/quant/screener/engine.ts` — predicate evaluator over a panel.
- `app/api/research/screen/route.ts` — `POST` rules → matching tickers +
  per-row forensic flags; tier-gated, cached by rule hash.
- `app/research/(tools)/screen/ScreenerPanel.tsx` — rule builder UI, results
  table with red/amber forensic badges, "save screen" (writes to a new
  `saved_screens` table, RLS own-rows — see migration note §10).

**Tier gating.** Preset screens (read-only) → **Plus (2)**. Custom rule builder
+ forensic detail + saved screens → **Pro (3)**. (Custom screeners are a Pro
moat input per `RESEARCH.md §6.8 line 497`.)

**Effort.** **M — ~5–6 dev-days.** Forensic models 2d, rule engine 1.5d, route 0.5d, UI 2d.

---

## 4. Portfolio Optimization (beyond the first Markowitz slice)

**Purpose.** Extend the in-flight `optimize.ts` mean-variance slice with the
methods PMs actually trust: **risk parity, Black-Litterman, real constraints,
rebalancing** — the "portfolio-level analytics" Pro entitlement
(`RESEARCH.md §6.7 line 502`).

**Methodology / formulas.**
- **Covariance estimation**: sample Σ + **Ledoit-Wolf shrinkage** toward a
  constant-correlation target (sample Σ is unstable for optimization).
- **Risk parity**: solve for `w` s.t. risk contributions equalize:
  `RCᵢ = wᵢ·(Σw)ᵢ / (wᵀΣw)` all equal. Cyclical-coordinate / Newton iteration
  in pure TS (no QP solver dependency).
- **Black-Litterman**: posterior `E[R] = [(τΣ)⁻¹ + PᵀΩ⁻¹P]⁻¹ ·
  [(τΣ)⁻¹Π + PᵀΩ⁻¹Q]`, prior `Π = δΣw_mkt` (reverse-optimized from market
  weights). Views `P,Q` entered by the user; uncertainty `Ω` from view
  confidence. **Frame views impersonally** (see §8): "a view that semis
  outperform by 3%" not "you believe…".
- **Constraints**: long-only (simplex projection, already needed by the core),
  box `lᵢ ≤ wᵢ ≤ uᵢ`, group/sector caps, max-position, optional turnover budget.
- **Rebalancing**: drift bands (rebalance when `|wᵢ − targetᵢ| > band`) and/or
  calendar; report trades + estimated cost (reuse §1 `costs.ts`).

**Required data + source.**
- Return panel (for Σ) → `prices.ts` → `metrics.ts` returns.
- Market-cap weights for BL prior → FMP quote `marketCap`.
- Holdings come from the user's `watchlists` or a CSV import (CSV import is the
  P1 portfolio path in `RESEARCH.md §6.5 line 455`).

**File-level plan.**
- `lib/quant/optimize/covariance.ts` — sample + Ledoit-Wolf shrinkage.
- `lib/quant/optimize/riskParity.ts`
- `lib/quant/optimize/blackLitterman.ts`
- `lib/quant/optimize/constraints.ts` — projections / feasibility.
- `lib/quant/optimize/rebalance.ts` — drift bands, trade list.
- `app/api/research/optimize/route.ts` — `POST` (holdings, method, constraints,
  views) → weights + diagnostics; tier-gated, cached by input hash.
- `app/research/(tools)/optimize/OptimizePanel.tsx` — method selector,
  constraint inputs, efficient-frontier / RC bar chart, trade list.

**Tier gating.** **Pro (3)** only (portfolio-level analytics).

**Effort.** **XL — ~10–13 dev-days.** Covariance/shrinkage 2d, risk parity 2d,
BL 3d, constraints/rebalance 2d, route 1d, UI 3d. (Matrix inverse/solve is the
risk — keep matrices small, N≤~50 positions per `RESEARCH.md §6.7`.)

---

## 5. Risk Analytics

**Purpose.** VaR/CVaR, drawdown, beta & factor-risk decomposition, correlation
and simple regime detection — table stakes for a PM.

**Methodology / formulas.**
- **VaR** at confidence `c`: historical (empirical quantile of returns),
  parametric (`VaR = μ − z_c·σ`), and Monte-Carlo (multivariate-normal draws
  from Σ). **CVaR/Expected Shortfall** = mean loss beyond VaR.
- **Drawdown**: peak-to-trough series, max DD, time-to-recover (from
  `metrics.maxDrawdown`, extended to the full DD path).
- **Beta / factor-risk decomposition**: portfolio variance split into
  systematic (`βᵀΣ_F β`) + idiosyncratic; per-factor risk contribution.
- **Correlation / regime**: correlation matrix; rolling correlation; a *simple*
  regime flag (e.g. realized-vol tercile or trailing-corr spike) — explicitly
  *not* a predictive model, labeled descriptive.

**Required data + source.**
- Return panel → `prices.ts`/`metrics.ts`.
- A benchmark series (SPY/ACWI) for beta → FMP historical.
- Factor return series from §2 for factor-risk decomposition.

**File-level plan.**
- `lib/quant/risk/var.ts` (historical/parametric/MC + CVaR).
- `lib/quant/risk/decomposition.ts` (systematic/idiosyncratic, factor RC).
- `lib/quant/risk/correlation.ts` (matrix, rolling, regime flag).
- `app/api/research/risk/route.ts` — `POST` holdings → risk report; tier-gated,
  cached.
- `app/research/(tools)/risk/RiskPanel.tsx` — VaR/CVaR cards, DD chart,
  correlation heatmap, factor-risk bars.

**Tier gating.** Single-asset VaR/vol/DD → **Plus (2)**. Portfolio
decomposition + correlation/regime → **Pro (3)**.

**Effort.** **L — ~7–9 dev-days.** VaR/CVaR 2d, decomposition 2d, correlation/regime 1.5d, route 0.5d, UI 3d.

---

## 6. Scenario & Stress Testing

**Purpose.** "What happens to this portfolio if X" — historical replays and
hypothetical shocks.

**Methodology / formulas.**
- **Historical scenarios**: replay named windows (2008 GFC, Mar-2020 COVID,
  2022 rate shock) — apply the realized asset returns over that window to current
  weights; report path + drawdown. Where an asset lacks history, proxy via its
  estimated factor/beta exposure to the scenario.
- **Hypothetical shocks**: user sets factor/market moves (e.g. "equities −20%,
  rates +100bps, credit spreads +150bps"); translate to asset P&L via
  sensitivities: `ΔP_i ≈ Σ_k βᵢ,ₖ · shockₖ` (beta to market + factor betas from
  §2/§5). Portfolio impact = weighted sum.
- **Correlated stress**: optionally draw from Σ conditioned on the shock (stress
  the mean, keep covariance) for a distribution of outcomes, reusing the MC VaR
  engine from §5.

**Required data + source.**
- Historical windows → `prices.ts` (date-bounded).
- Sensitivities → betas from §2/§5.
- Scenario library shipped as static JSON (`lib/quant/scenario/library.ts`) so
  it works **with no API key** (graceful degradation).

**File-level plan.**
- `lib/quant/scenario/library.ts` — curated historical windows + preset shocks.
- `lib/quant/scenario/engine.ts` — pure `applyScenario(holdings, scenario, betas)`.
- `app/api/research/scenario/route.ts` — `POST`; tier-gated, cached.
- `app/research/(tools)/scenario/ScenarioPanel.tsx` — scenario picker, custom
  shock sliders, before/after bars, impact-by-holding table.

**Tier gating.** **Pro (3)**.

**Effort.** **M — ~5–6 dev-days.** Engine 2d, library curation 1d, route 0.5d, UI 2.5d.

---

## 7. Performance Attribution

**Purpose.** Explain *where* return came from: allocation vs selection (Brinson)
and contribution by holding / by factor.

**Methodology / formulas.**
- **Brinson-Fachler** vs a benchmark, per sector/group:
  - Allocation: `(w_p − w_b)·(R_b,sector − R_b,total)`
  - Selection: `w_b·(R_p,sector − R_b,sector)`
  - Interaction: `(w_p − w_b)·(R_p,sector − R_b,sector)`
  - Total active = Σ over sectors; reconcile to `R_p − R_b`.
- **Contribution by holding**: `CTRᵢ = wᵢ · rᵢ` (and to active return vs bench).
- **Factor attribution**: from §2's regression, contribution `= βₖ · F_k,return`
  over the period; residual = selection/α.
- Multi-period linking: geometric (Carino) smoothing so single-period effects
  compound to the total — note as a known subtlety in the report.

**Required data + source.**
- Holdings + weights over time → `watchlists` / CSV import / a positions table.
- Benchmark weights & sector returns → FMP (sector performance + constituents)
  or a shipped benchmark proxy when key absent.
- Factor returns → §2.

**File-level plan.**
- `lib/quant/attribution/brinson.ts`
- `lib/quant/attribution/contribution.ts` (holding + factor)
- `app/api/research/attribution/route.ts` — `POST`; tier-gated, cached.
- `app/research/(tools)/attribution/AttributionPanel.tsx` — Brinson waterfall,
  contribution table (sortable), factor-vs-selection split.

**Tier gating.** **Pro (3)**.

**Effort.** **M — ~5–6 dev-days.** Brinson 2d, contribution/linking 1.5d, route 0.5d, UI 2d.

---

## 8. AI Performance-Based Decision Support (Claude explains, never advises)

**Purpose.** Use `atlasAgent` so Claude **explains and cites** the deterministic
quant outputs above — *without* personalized investment advice. This preserves
the **publisher's exclusion** (`RESEARCH.md §6 lines 621–632`), which is a
permanent product policy, not a toggle.

**The hard rule (restate in code and prompt).**
- Outputs are **impersonal**: addressed to subscribers as a class, never tailored
  to *this user's* portfolio suitability, risk tolerance, or circumstances
  (MiFID II). No "you should buy/sell/hold"; no personal recommendation; no
  market-timing call aimed at an individual (*Lowe v. SEC*).
- Claude is **explanation + extraction, not a scoring oracle** (`RESEARCH.md
  §2.6 line 99`). All numbers are computed in `lib/quant/`; Claude only narrates
  them and surfaces qualitative signals from filings/news.

**How it works (build on `lib/atlasAgent.ts`).**
- Add **read-only quant tools** to the existing tool array, each returning the
  *already-computed* JSON from §1–§7 (the agent does **not** recompute):
  `get_factor_exposures`, `get_backtest_summary`, `get_risk_report`,
  `get_attribution`, `get_scenario_result`, `get_forensic_flags`.
- Tools fetch from the same internal compute functions (not the public routes),
  so provenance is intact and there's no double rate-limit charge.
- Extend `SYSTEM_PROMPT` with quant-specific guardrails:
  - "Explain what each metric means and what drove it. Cite the data source and
    as-of date for every figure (FMP endpoint / `pillar_scores` row)."
  - "Frame everything impersonally and educationally. Never recommend an action
    for the reader. Never reference 'your portfolio' as advice — describe the
    *example* portfolio's properties."
  - "Always present strengths and risks (already in the base prompt)."
- **Output guard**: a post-generation linter (`lib/quant/ai/guard.ts`) that
  rejects/re-prompts if the text contains second-person imperatives
  ("you should", "buy", "sell now", "I recommend"). Cheap regex backstop layered
  under the prompt — defense in depth.
- **Auditability**: return an audit trail (which tool, which FMP endpoint, what
  timestamp) alongside the prose — `RESEARCH.md §6.8 line 501` ("prose without
  provenance is not defensible to compliance").
- Render with `<Disclaimer variant="ai" />` co-located (EU AI Act Art. 50, the
  existing component already does this).

**Cost control.** This path *does* call Anthropic → reuse
`consumeAnalysisCredit(identity, tier)` and `analysisCache` exactly as the
existing `/api/analysis/[ticker]` route does. Use `claude-haiku-4-5` (matches
`atlasAgent.ts`); escalate model only behind the monthly ceiling guard.

**File-level plan.**
- Extend `lib/atlasAgent.ts` (new tools + prompt) **or** add
  `lib/quant/ai/quantAgent.ts` wrapping it to keep the asset-analysis agent
  lean.
- `lib/quant/ai/guard.ts` — impersonality linter.
- `app/api/research/explain/route.ts` — `POST {tool, inputs}` → cited prose;
  AI-rate-limited + cached.
- `app/research/(tools)/explain/ExplainPanel.tsx` — chat-style Q&A over the
  current workbench result, with inline citations + audit trail expander.

**Tier gating.** **Pro (3)** (AI portfolio Q&A is the Pro entitlement,
`RESEARCH.md §6.5 line 383`). Each call is AI-metered.

**Effort.** **M — ~5–7 dev-days.** Tools+prompt 2d, guard 1d, route+cache 1d, UI 2d, compliance review buffer.

---

## 9. Cross-cutting constraints (honor + restate in every PR)

1. **"This is NOT the Next.js you know."** Before writing any route handler,
   `proxy.ts` edit, or `next.config.ts` change, read the matching guide under
   `node_modules/next/dist/docs/` (esp. `01-app/03-api-reference`). Middleware is
   **`proxy.ts`** (exports `proxy()` + `config`), not `middleware.ts`. Dynamic
   route `params` are a **Promise** — already this repo's pattern.
2. **Graceful degradation.** Every data path must work with **no API keys**:
   `prices.ts`/`fundamentals.ts` return typed "unavailable" sentinels; scenario
   library + preset screens ship as static data; `analysisCache`/`rateLimit`
   already fall back to in-memory; routes return `503`/placeholder, never crash.
3. **Tier is server-enforced and non-client-trustable.** Gate in the route via
   `getAuthContext()` (Supabase session / RLS `profiles.tier`). `TierContext` /
   `useTier()` is for **display only** (blur teasers). Never accept a tier from
   the client.
4. **Pure-TS, server-side fetch, cache.** All math in `lib/quant/**` as pure
   deterministic functions (unit-testable, no I/O). All provider calls
   server-side only with `AbortSignal.timeout` (no key ever reaches the client
   bundle — `RESEARCH.md §3.x`). Cache derived results by input hash via
   `analysisCache`.
5. **Two limiters.** Anthropic-backed endpoints (§8) → `consumeAnalysisCredit`
   (protects the monthly bill). Pure-compute endpoints (§1–§7) → a separate
   cheaper `lib/quant/quota.ts` capped by provider-call/CPU budget, so heavy
   backtests don't burn AI credits and vice-versa.
6. **Publisher's exclusion is permanent.** Every feature reviewed against the
   bright line in `RESEARCH.md §6` before shipping. Impersonal, educational, no
   personalized buy/sell. `<Disclaimer>` (standing + AI variants) on every quant
   screen. Outside-counsel memo (`RESEARCH.md §11 item 17`) before public launch.
7. **Auditability over flash.** Every figure carries source + as-of date; AI
   prose carries a tool/endpoint/timestamp audit trail.

---

## 10. Persistence additions (new migrations)

Follow the existing migration style (`supabase/migrations/`, RLS-first,
service-role writes for reference data, own-rows for user data):

- `0003_saved_screens.sql` — `saved_screens(id, user_id, name, rules jsonb, …)`,
  RLS own-rows (mirror `watchlists` policies). For §3.
- `0004_portfolios.sql` — `portfolios` + `positions(portfolio_id, ticker,
  weight, as_of)`, RLS own-rows. Powers §4–§7 (also satisfies the P1 CSV-import
  portfolio path). Until then, derive holdings from `watchlists`.
- **Reuse `pillar_scores`** as the panel source for backtests/factors — no
  schema change needed; it is the data moat (`RESEARCH.md §6.8`).
- Optional `factor_returns(date, factor, ret)` cache table (service-role write)
  to avoid recomputing factor-mimicking series on every attribution call.

---

## 11. Prioritized sequencing (RICE)

RICE = (Reach × Impact × Confidence) / Effort. Reach = share of target
quant/PM users touched (1–10). Impact (0.25–3). Confidence (0–1). Effort in
dev-days (from each section). Score = R·I·C / E (higher = do sooner).

| # | Item | Reach | Impact | Conf | Effort (d) | RICE | Tier | Order |
|---|------|:----:|:------:|:----:|:----------:|:----:|:----:|:-----:|
| 0 | **Shared infra** (prices/fundamentals/panel, `/research` shell, quota) | 10 | 3 | 0.9 | 6 | **4.5** | — | **1st (blocker)** |
| 2 | Factor / signal research | 9 | 2.5 | 0.8 | 8 | **2.25** | 2/3 | 2nd |
| 5 | Risk analytics (VaR/CVaR/DD) | 8 | 2.5 | 0.8 | 8 | **2.0** | 2/3 | 3rd |
| 3 | Screeners + forensic flags | 8 | 2 | 0.85 | 5.5 | **2.47** | 2/3 | 4th |
| 1 | Backtesting engine | 7 | 3 | 0.7 | 9 | **1.63** | 3 | 5th |
| 8 | AI explain/cite (decision support) | 7 | 2.5 | 0.8 | 6 | **2.33** | 3 | 6th |
| 4 | Portfolio optimization (RP/BL/constraints) | 6 | 3 | 0.65 | 12 | **0.98** | 3 | 7th |
| 7 | Performance attribution (Brinson) | 5 | 2 | 0.75 | 5.5 | **1.36** | 3 | 8th |
| 6 | Scenario & stress testing | 5 | 2 | 0.7 | 5.5 | **1.27** | 3 | 9th |

**Recommended build order** (RICE + dependency-aware; infra first, then the
high-leverage analytics that several others depend on):
**0 → 2 → 5 → 3 → 8 → 1 → 7 → 6 → 4.**
Rationale: factor (2) and risk (5) outputs are inputs to backtest (1),
attribution (7), and scenario (6); AI explain (8) becomes far more valuable once
factor+risk exist to cite; optimization (4) is highest-effort/lowest-confidence,
so it lands last despite high impact. Screeners (3) ship early as a quick,
high-confidence Plus/Pro win and seed the custom-screener data moat.

---

## 12. npm libraries worth considering

> **Adding any dependency requires the owner's explicit approval** (per
> `CLAUDE.md` house rules and the data-provider/security posture in
> `RESEARCH.md §3`). The strong default is **pure-TS in `lib/quant/`, zero new
> runtime deps** — it keeps the bundle small, the CSP tight, and the math
> auditable. Listed here only as *evaluation candidates*.

| Need | Candidate | Note / why maybe-not |
|------|-----------|----------------------|
| Linear algebra (matrix inverse/solve for §4 BL, §2 regression) | `ml-matrix` | Small, well-typed. Strongest case for one dep; otherwise hand-roll Cholesky/QR for N≤50. |
| Optimization / numerics | `numeric`, `fmin` | Older/unmaintained; prefer purpose-built iterative solvers (risk-parity coordinate descent) in pure TS. |
| Stats distributions (z, t, normal CDF for parametric VaR) | `jstat`, `@stdlib/stats` | `@stdlib` is modular (import only the fn). Or hand-roll erf/normal CDF — trivial and dep-free. |
| Date handling for panels/windows | `date-fns` | Tree-shakeable; but native `Intl`/`Date` likely sufficient for daily series. |
| CSV import (portfolios, §4/§7) | `papaparse` | Mature; needed only when CSV import ships. Validate server-side. |
| Charts (equity curve, heatmaps, frontier) | `lightweight-charts` (TradingView), `visx`, or hand-rolled SVG | Hand-rolled SVG matches the existing `ScoreGauge`/`PillarBar` style and adds zero deps; reach for a lib only if interactivity demands it. |
| Backtesting frameworks | *(none)* | No JS backtester is worth the dependency + look-ahead risk; the vectorized engine in §1 is small and gives full control over costs/OOS. |

**Verdict:** at most evaluate `ml-matrix` (for §4) and `papaparse` (for CSV).
Everything else: pure-TS in `lib/quant/`.

---

*This document is internal strategic/engineering planning. Nothing herein is
investment, legal, or regulatory advice. The publisher's-exclusion posture must
be confirmed by outside counsel before public launch (`RESEARCH.md §6`, §11).*
