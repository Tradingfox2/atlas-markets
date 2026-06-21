/**
 * Server-side dashboard data: live index quotes, biggest gainers, and the
 * signed-in user's watchlist (from Supabase) — falling back to most-active when
 * the user has no watchlist or isn't signed in. All real; no mock.
 */
import {
  getIndexQuotes,
  getBiggestGainers,
  getMostActive,
  getQuotes,
  fmpConfigured,
  type Quote,
} from "./client";
import { createSupabaseServerClient, supabaseConfigured } from "@/lib/supabase/server";

export interface DashboardData {
  configured: boolean;
  indices: Quote[];
  hot: Quote[];
  active: Quote[];
  watchlist: Quote[];
  watchlistSource: "user" | "active";
}

const INDEX_SYMBOLS = ["^GSPC", "^IXIC", "^DJI", "^VIX"];

export async function getDashboardData(): Promise<DashboardData> {
  const [indices, gainers, active] = await Promise.all([
    getIndexQuotes(INDEX_SYMBOLS),
    getBiggestGainers(),
    getMostActive(),
  ]);

  let watchlist: Quote[] = [];
  let watchlistSource: "user" | "active" = "active";

  if (supabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: rows } = await supabase
          .from("watchlists")
          .select("ticker")
          .eq("user_id", user.id)
          .limit(8);
        const tickers = (rows ?? []).map((x: { ticker: string }) => x.ticker);
        if (tickers.length) {
          watchlist = await getQuotes(tickers);
          watchlistSource = "user";
        }
      }
    } catch {
      /* fall through to market movers */
    }
  }

  if (watchlist.length === 0) {
    watchlist = active.slice(0, 6);
    watchlistSource = "active";
  }

  return {
    configured: fmpConfigured(),
    indices,
    hot: gainers.slice(0, 6),
    active,
    watchlist,
    watchlistSource,
  };
}
