/**
 * Insights data: computes fundamental scores across the user's watchlist (or
 * recently-scored tickers, or most-active as fallback) for cross-sectional
 * visualization, and reads coverage stats from the pillar_scores moat. Visiting
 * Insights also enriches the moat (fire-and-forget). All real; no mock.
 */
import { getFundamentalScore } from "./scoring";
import { recordPillarScores } from "./persistScores";
import { getMostActive, fmpConfigured } from "./client";
import { createSupabaseServerClient, supabaseConfigured } from "@/lib/supabase/server";

export const PILLAR_NAMES = ["Profitability", "Growth", "Financial Health", "Cash Generation", "Valuation"];

export interface InsightRow {
  ticker: string;
  composite: number;
  pillars: Record<string, number>;
}

export interface InsightsData {
  configured: boolean;
  rows: InsightRow[];
  source: "watchlist" | "recent" | "active";
  moat: { snapshots: number; tickers: number; since: string | null };
}

async function pickTickers(): Promise<{ tickers: string[]; source: InsightsData["source"] }> {
  if (supabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from("watchlists").select("ticker").eq("user_id", user.id).limit(12);
        const t = (data ?? []).map((r: { ticker: string }) => r.ticker);
        if (t.length) return { tickers: t, source: "watchlist" };
      }
      const { data: recent } = await supabase
        .from("pillar_scores")
        .select("ticker, as_of")
        .order("as_of", { ascending: false })
        .limit(40);
      const uniq = [...new Set((recent ?? []).map((r: { ticker: string }) => r.ticker))].slice(0, 8);
      if (uniq.length) return { tickers: uniq, source: "recent" };
    } catch {
      /* fall through */
    }
  }
  const active = await getMostActive();
  return { tickers: active.slice(0, 6).map((q) => q.symbol), source: "active" };
}

async function moatStats(): Promise<InsightsData["moat"]> {
  if (!supabaseConfigured) return { snapshots: 0, tickers: 0, since: null };
  try {
    const supabase = await createSupabaseServerClient();
    const { count } = await supabase.from("pillar_scores").select("*", { count: "exact", head: true });
    const { data: oldest } = await supabase.from("pillar_scores").select("as_of").order("as_of", { ascending: true }).limit(1);
    const { data: tickRows } = await supabase.from("pillar_scores").select("ticker").limit(2000);
    const tickers = new Set((tickRows ?? []).map((r: { ticker: string }) => r.ticker)).size;
    return { snapshots: count ?? 0, tickers, since: oldest && oldest[0] ? oldest[0].as_of : null };
  } catch {
    return { snapshots: 0, tickers: 0, since: null };
  }
}

/** Latest pillar_scores row per ticker, read from the DB (no FMP calls). */
async function latestScoresFromDb(tickers: string[]): Promise<Map<string, InsightRow>> {
  const out = new Map<string, InsightRow>();
  if (!supabaseConfigured || tickers.length === 0) return out;
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("pillar_scores")
      .select("ticker, as_of, profitability, growth, financial_health, cash_generation, valuation, composite")
      .in("ticker", tickers)
      .order("as_of", { ascending: false });
    for (const r of data ?? []) {
      const row = r as Record<string, number | string | null>;
      const ticker = String(row.ticker);
      if (out.has(ticker)) continue; // first row = latest (ordered desc)
      const pillars: Record<string, number> = {};
      const map: [string, string][] = [
        ["Profitability", "profitability"],
        ["Growth", "growth"],
        ["Financial Health", "financial_health"],
        ["Cash Generation", "cash_generation"],
        ["Valuation", "valuation"],
      ];
      for (const [name, col] of map) {
        const v = Number(row[col]);
        if (Number.isFinite(v)) pillars[name] = v;
      }
      out.set(ticker, { ticker, composite: Number(row.composite) || 0, pillars });
    }
  } catch {
    /* ignore */
  }
  return out;
}

export async function getInsightsData(): Promise<InsightsData> {
  const { tickers, source } = await pickTickers();

  // Read from the moat first; only compute the ones not yet scored (bounded).
  const fromDb = await latestScoresFromDb(tickers);
  const missing = tickers.filter((t) => !fromDb.has(t)).slice(0, 6);
  const computed = await Promise.all(missing.map(async (t) => ({ t, s: await getFundamentalScore(t) })));
  for (const { t, s } of computed) {
    if (!s) continue;
    void recordPillarScores(t, s); // enrich the moat
    fromDb.set(t, { ticker: t, composite: s.composite, pillars: Object.fromEntries(s.pillars.map((p) => [p.name, p.score])) });
  }

  const rows = [...fromDb.values()].sort((a, b) => b.composite - a.composite);
  const moat = await moatStats();
  return { configured: fmpConfigured(), rows, source, moat };
}
