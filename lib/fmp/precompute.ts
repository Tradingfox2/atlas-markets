/**
 * Quota-safe batch scorer. Computes fundamental scores for a universe and
 * upserts them into pillar_scores (service-role). Runs on a schedule so pages
 * can READ scores from the DB instead of fanning out live FMP calls per view
 * (the free tier is ~250 calls/day; each score = ~3 calls).
 *
 * Universe priority: tracked tickers (watchlists + already-scored) first, then
 * market movers, deduped and capped. Processed sequentially to respect limits.
 */
import { getFundamentalScore } from "./scoring";
import { recordPillarScores } from "./persistScores";
import { getMostActive, getBiggestGainers } from "./client";
import { createSupabaseAdminClient, supabaseAdminConfigured } from "@/lib/supabase/admin";

export interface PrecomputeResult {
  attempted: number;
  written: number;
  skipped: number;
}

async function defaultUniverse(): Promise<string[]> {
  const ordered: string[] = [];
  const seen = new Set<string>();
  const add = (s: string) => {
    if (s && !seen.has(s)) {
      seen.add(s);
      ordered.push(s);
    }
  };

  // Priority: tickers users actually track / we've already scored.
  if (supabaseAdminConfigured) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: wl } = await admin.from("watchlists").select("ticker").limit(500);
      for (const r of wl ?? []) add(String((r as { ticker: string }).ticker));
      const { data: ps } = await admin.from("pillar_scores").select("ticker").limit(2000);
      for (const r of ps ?? []) add(String((r as { ticker: string }).ticker));
    } catch {
      /* ignore */
    }
  }

  // Fill the rest with current market movers.
  const [active, gainers] = await Promise.all([getMostActive(), getBiggestGainers()]);
  for (const q of [...active, ...gainers]) add(q.symbol);

  return ordered;
}

export async function runUniversePrecompute(cap = 25, tickers?: string[]): Promise<PrecomputeResult> {
  const universe = (tickers && tickers.length ? tickers : await defaultUniverse()).slice(0, cap);
  let written = 0;
  let skipped = 0;
  for (const t of universe) {
    const score = await getFundamentalScore(t); // cached 6h; ~3 FMP calls cold
    if (score) {
      await recordPillarScores(t, score);
      written += 1;
    } else {
      skipped += 1;
    }
  }
  return { attempted: universe.length, written, skipped };
}
