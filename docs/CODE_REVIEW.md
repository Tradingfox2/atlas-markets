# Atlas Markets — Code Review / Evaluation

**Date:** 2026-06-19 · **Reviewer:** Claude (senior-fullstack lens) · **Build:** ✅ clean (18 routes, TypeScript green)

This is an honest evaluation of the app as built across the session. Verified items were
checked against the code; risks are called out as risks, not asserted as passing.

---

## ✅ Verified strong

| Area | Evidence |
|---|---|
| **Secret isolation** | `SERVICE_ROLE_KEY` / `STRIPE_SECRET_KEY` referenced **only** in `lib/supabase/admin.ts` + `lib/stripe.ts` (server-only). No secret env or `dangerouslySetInnerHTML` in any client `.tsx`. |
| **Server/client boundary** | All FMP **value** imports live in server `page.tsx` files; client components import **types only** from `lib/fmp/*`. Build passing confirms no `next/headers` leak. |
| **Tier trust** | Analysis route derives tier from the Supabase session (`lib/auth.ts#getAuthContext`), not the client header. `profiles.tier` is RLS-read-only (no user UPDATE policy) → not self-escalatable. |
| **Payments** | Stripe webhook verifies signature before any DB write; tier set only via service role; Checkout keeps card data off our server (PCI SAQ A). |
| **AuthZ data** | `watchlists` RLS = row-ownership; `/auth/confirm` open-redirect guarded to same-origin. |
| **Cost control** | Per-tier Redis limits + monthly ceiling on the Claude endpoint; 24h analysis cache. |
| **No mock** | Zero `mockData` references in `app/`,`lib/`,`components/`; failures render "unavailable" states, never fabricated data. |
| **Interconnection** | watchlist write→Dashboard/Insights read; every Asset view persists `pillar_scores`→Insights moat; clickable tickers; search→Asset. |

---

## 🔴 P1 — should fix before relying on it

1. **AI agent still uses FMP v3 endpoints** — `lib/atlasAgent.ts` tool calls hit `/api/v3/quote`, `/api/v3/ratios-ttm`, `/api/v3/financial-growth`. The account key is **stable-API, lower-tier**; v3 likely returns errors → the tools fall back to placeholders → the live "AI Analysis" panel produces generic, data-free output. **Fix:** route `atlasAgent` tools through `lib/fmp/client.ts` (stable) like the rest of the app.

2. **FMP free-tier quota fan-out** — Insights and Screener call `getFundamentalScore` per symbol (3 FMP calls each) across up to ~40 symbols → up to ~120 calls on a cold render, against a **250/day** cap. The 6h cache helps, but a few cold Screener/Insights loads can exhaust the day. **Fix:** precompute scores on a schedule into `pillar_scores` and have Insights/Screener **read from the DB** instead of recomputing live; lower the live cap; lengthen cache.

3. **Live rendering never visually verified** — the dev sandbox blocks outbound network, so no page has been confirmed rendering *real* FMP data end-to-end (all preview checks showed graceful "unavailable" states). **Fix:** a 10-minute `npm run dev` smoke test on a networked machine across all routes.

4. **Two inferred FMP REST paths** — `key-metrics-ttm` and `income-statement-growth` (used for the Growth pillar) were not connector-confirmed (the others were). If a path/field is wrong, the Growth pillar silently drops to null (graceful but degraded). **Fix:** confirm those two on a networked run.

5. **Service-role key is load-bearing for the data story** — without `SUPABASE_SERVICE_ROLE_KEY`, `pillar_scores` never populates and Insights coverage shows 0. The moat/trend narrative depends on it. (Config, but central.)

---

## 🟡 P2 — maintainability / nice-to-have

1. **Duplicate FMP history fetchers** — `lib/quant/marketData.ts` (stable+v3, for /research) and `lib/fmp/client.ts#getDailyCloses` (stable light) both fetch history with different conventions. Consolidate to one.
2. **No automated tests** — zero test runner. Highest-value first tests are the **pure functions**: `lib/quant/{stats,metrics,optimize}` (Sharpe/Sortino/covariance/optimizer) and `lib/fmp/scoring` band thresholds + `normalizeQuote`. These are deterministic and trivial to cover.
3. **Dead code** — `components/ui/Skeleton.tsx` appears unused (only referenced in `globals.css`); `app/api/quote/[ticker]/route.ts` (FMP v3) may be unused now that pages fetch server-side — verify and remove.
4. **Stale doc** — `docs/QUANT_ROADMAP.md` still references the deleted `mockData.nvda`.
5. **Tier UX vs. truth** — the Topbar tier switcher is still a client demo toggle; it can show a *higher* tier locally than the user's real `profiles.tier`. Server enforcement is correct, but the client UX can mislead. Consider seeding `TierContext` from the real profile and capping the switcher.

---

## Prioritized fix list

1. **[P1]** Migrate `atlasAgent.ts` tools to the stable FMP client (restores real AI analysis).
2. **[P1]** Quota strategy: scheduled score precompute → DB; Insights/Screener read DB. (Also makes the score-over-time trend chart possible.)
3. **[P1]** Networked smoke test of all 18 routes; confirm `key-metrics-ttm` + `income-statement-growth` shapes.
4. **[P2]** Unit tests for `lib/quant/*` and `lib/fmp/scoring`.
5. **[P2]** Consolidate history fetchers; remove dead code; fix stale roadmap doc; seed TierContext from profile.

**Overall:** architecture is sound and security-disciplined; the gaps are (a) one real correctness bug (AI agent on v3), (b) operational quota risk, and (c) lack of live + automated verification — not structural flaws.
