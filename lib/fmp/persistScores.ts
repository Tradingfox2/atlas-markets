/**
 * Persists computed pillar scores into the public.pillar_scores time series
 * (the data moat). Uses the service-role client (writes bypass RLS; pillar_scores
 * has no user-write policy). Idempotent per ticker+day via upsert. No-ops when
 * the service role key is absent. Fire-and-forget — never blocks page render.
 */
import { createSupabaseAdminClient, supabaseAdminConfigured } from "@/lib/supabase/admin";
import type { FundamentalScore } from "./scoring";

export async function recordPillarScores(symbol: string, score: FundamentalScore): Promise<void> {
  if (!supabaseAdminConfigured) return;
  try {
    const admin = createSupabaseAdminClient();
    const byName: Record<string, number> = Object.fromEntries(score.pillars.map((p) => [p.name, p.score]));
    await admin.from("pillar_scores").upsert(
      {
        ticker: symbol,
        as_of: new Date().toISOString().slice(0, 10),
        profitability: byName["Profitability"] ?? null,
        growth: byName["Growth"] ?? null,
        financial_health: byName["Financial Health"] ?? null,
        cash_generation: byName["Cash Generation"] ?? null,
        valuation: byName["Valuation"] ?? null,
        composite: score.composite,
      },
      { onConflict: "ticker,as_of" }
    );
  } catch (err) {
    console.error("[moat] Failed to persist pillar scores for", symbol, err);
  }
}
