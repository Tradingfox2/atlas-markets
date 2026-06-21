import Shell from "../shell";
import ReviewsPage from "./ReviewsPage";
import { getIndexQuotes, getBiggestGainers, getMostActive, fmpConfigured, type Quote } from "@/lib/fmp/client";

export interface ReviewsData {
  configured: boolean;
  date: string;
  indices: Quote[];
  topGainer: Quote | null;
  mostActiveLeader: Quote | null;
  activeAdvancing: number;
  activeTotal: number;
  gainersTotal: number;
}

const INDEX_SYMBOLS = ["^GSPC", "^IXIC", "^DJI", "^VIX"];

async function getReviewsData(): Promise<ReviewsData> {
  const [indices, gainers, active] = await Promise.all([
    getIndexQuotes(INDEX_SYMBOLS),
    getBiggestGainers(),
    getMostActive(),
  ]);

  const topGainer = [...gainers].sort((a, b) => b.changePct - a.changePct)[0] ?? null;
  const mostActiveLeader = active[0] ?? null;
  const activeAdvancing = active.filter((q) => q.changePct > 0).length;

  return {
    configured: fmpConfigured(),
    date: new Date().toISOString().slice(0, 10),
    indices,
    topGainer,
    mostActiveLeader,
    activeAdvancing,
    activeTotal: active.length,
    gainersTotal: gainers.length,
  };
}

export default async function Reviews() {
  const data = await getReviewsData();
  return (
    <Shell>
      <ReviewsPage data={data} />
    </Shell>
  );
}
