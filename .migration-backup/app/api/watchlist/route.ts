import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, supabaseConfigured } from "@/lib/supabase/server";

/**
 * Watchlist CRUD for the signed-in user. Ownership is enforced by Supabase RLS
 * (watchlists_*_own policies) — every query is scoped to auth.uid(). The
 * Dashboard reads this table, so adds/removes here flow through dynamically.
 */
function cleanTicker(raw: unknown): string {
  return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9.]/g, "").slice(0, 10);
}

async function ctx() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET() {
  if (!supabaseConfigured) return NextResponse.json({ tickers: [] });
  const { supabase, user } = await ctx();
  if (!user) return NextResponse.json({ tickers: [] });
  const { data } = await supabase
    .from("watchlists")
    .select("ticker")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return NextResponse.json({ tickers: (data ?? []).map((r: { ticker: string }) => r.ticker) });
}

export async function POST(req: NextRequest) {
  if (!supabaseConfigured) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  const { supabase, user } = await ctx();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const ticker = cleanTicker(body.ticker);
  if (!ticker) return NextResponse.json({ error: "Invalid ticker" }, { status: 400 });

  const { error } = await supabase.from("watchlists").insert({ user_id: user.id, ticker });
  if (error && !/duplicate|unique/i.test(error.message)) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, ticker });
}

export async function DELETE(req: NextRequest) {
  if (!supabaseConfigured) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  const { supabase, user } = await ctx();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const ticker = cleanTicker(new URL(req.url).searchParams.get("ticker"));
  if (!ticker) return NextResponse.json({ error: "Invalid ticker" }, { status: 400 });

  const { error } = await supabase.from("watchlists").delete().eq("user_id", user.id).eq("ticker", ticker);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, ticker });
}
