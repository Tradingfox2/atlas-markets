---
name: Atlas Markets migration
description: Key decisions and constraints from the Next.js→React Vite migration of Atlas Markets.
---

## Stack mapping
- Next.js server components → Express routes in `artifacts/api-server/src/routes/atlas.ts`
- `NEXT_PUBLIC_*` env vars → `VITE_*` for the frontend, plain names for the server
- `@supabase/ssr` `createBrowserClient` → used in frontend `artifacts/atlas-markets/src/lib/supabase/client.ts`
- Server-side Supabase uses service role key + admin client (no SSR cookie session in Express)
- Auth header pattern: frontend sends `Authorization: Bearer <supabase_access_token>`; server calls `getUserFromAuthHeader()`

## CSS approach
Tailwind v4 conflicted with the pnpm workspace setup. Replaced with raw CSS custom properties in `index.css` — `--bg`, `--panel`, `--panel2`, `--line`, `--txt`, `--muted`, `--teal`, `--teal2`, `--blue`, `--amber`, `--red`, `--purple`. No Tailwind imports anywhere.

**Why:** `@tailwindcss/vite` + tw-animate-css caused build errors; pure CSS vars are simpler, portable, and fast.

## FMP API notes
- Uses `stable` base URL (not `v3` for most endpoints)
- Batch quote endpoint is Premium-gated; all multi-symbol fetches do per-symbol calls
- `changePercentage` field name for quote/index, `changesPercentage` for gainers/active

## Required env vars (none set by default — app degrades gracefully)
- Frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Server: `FMP_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_TIER2`, `STRIPE_PRICE_TIER3`

## DB tables needed (not yet created)
- `watchlists`: `id, user_id, ticker, created_at` with RLS (owner only)
- `profiles`: `id, tier, stripe_customer_id` with RLS (owner only)
- Source SQL: `.migration-backup/supabase/migrations/`
