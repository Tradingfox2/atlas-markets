import Shell from "../shell";
import AssetPage from "./AssetPage";
import { getQuote, getDailyCloses } from "@/lib/fmp/client";
import { getFundamentalScore } from "@/lib/fmp/scoring";
import { recordPillarScores } from "@/lib/fmp/persistScores";
import { createSupabaseServerClient, supabaseConfigured } from "@/lib/supabase/server";

export default async function Asset({
  searchParams,
}: {
  searchParams: Promise<{ ticker?: string }>;
}) {
  const { ticker: raw } = await searchParams;
  const ticker = (raw ?? "AAPL").toUpperCase().replace(/[^A-Z0-9.]/g, "").slice(0, 10) || "AAPL";

  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 120);
  const fromStr = from.toISOString().slice(0, 10);
  const toStr = today.toISOString().slice(0, 10);

  const [quote, score, closes] = await Promise.all([
    getQuote(ticker),
    getFundamentalScore(ticker),
    getDailyCloses(ticker, fromStr, toStr),
  ]);

  // Capture the computed pillars into the time-series moat (best-effort).
  if (score) await recordPillarScores(ticker, score);

  // Read the composite-score history (includes today's just-written row).
  let scoreHistory: number[] = [];
  if (supabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase
        .from("pillar_scores")
        .select("composite, as_of")
        .eq("ticker", ticker)
        .order("as_of", { ascending: true })
        .limit(90);
      scoreHistory = (data ?? []).map((r: { composite: number }) => Number(r.composite)).filter(Number.isFinite);
    } catch {
      /* history is optional */
    }
  }

  return (
    <Shell>
      <AssetPage ticker={ticker} quote={quote} score={score} closes={closes.map((c) => c.close)} scoreHistory={scoreHistory} />
    </Shell>
  );
}
