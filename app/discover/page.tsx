import Shell from "../shell";
import DiscoverPage from "./DiscoverPage";
import { getBiggestGainers, getMostActive, fmpConfigured, type Quote } from "@/lib/fmp/client";
import { getFundamentalScore } from "@/lib/fmp/scoring";

export interface DiscoverItem {
  quote: Quote;
  source: "gainer" | "active";
  score: number | null;
  label: string | null;
}

export interface DiscoverData {
  configured: boolean;
  items: DiscoverItem[];
  scoredCount: number;
}

async function getDiscoverData(): Promise<DiscoverData> {
  const [gainers, active] = await Promise.all([getBiggestGainers(), getMostActive()]);

  // Merge movers, de-duping by symbol (gainers first).
  const seen = new Set<string>();
  const merged: { quote: Quote; source: "gainer" | "active" }[] = [];
  for (const q of gainers.slice(0, 6)) {
    if (seen.has(q.symbol)) continue;
    seen.add(q.symbol);
    merged.push({ quote: q, source: "gainer" });
  }
  for (const q of active.slice(0, 6)) {
    if (seen.has(q.symbol)) continue;
    seen.add(q.symbol);
    merged.push({ quote: q, source: "active" });
  }

  // Fetch real fundamental scores for the first few symbols only (keeps the
  // request count modest). The rest render without a composite score.
  const SCORE_LIMIT = 6;
  const scores = await Promise.all(
    merged.map((m, i) => (i < SCORE_LIMIT ? getFundamentalScore(m.quote.symbol) : Promise.resolve(null)))
  );

  const items: DiscoverItem[] = merged.map((m, i) => ({
    quote: m.quote,
    source: m.source,
    score: scores[i]?.composite ?? null,
    label: scores[i]?.label ?? null,
  }));

  return {
    configured: fmpConfigured(),
    items,
    scoredCount: items.filter((i) => i.score != null).length,
  };
}

export default async function Discover() {
  const data = await getDiscoverData();
  return (
    <Shell>
      <DiscoverPage data={data} />
    </Shell>
  );
}
