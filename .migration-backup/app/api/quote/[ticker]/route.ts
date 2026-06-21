import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;

  if (!ticker || !/^[A-Za-z0-9.]{1,10}$/.test(ticker)) {
    return NextResponse.json({ error: "Invalid ticker" }, { status: 400 });
  }

  const apiKey = process.env.FMP_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "FMP_API_KEY not configured" },
      { status: 503 }
    );
  }

  const res = await fetch(
    `https://financialmodelingprep.com/api/v3/quote/${ticker.toUpperCase()}?apikey=${apiKey}`,
    { next: { revalidate: 60 } }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Upstream request failed" }, { status: 502 });
  }

  const data = await res.json();
  const q = data[0];
  if (!q) {
    return NextResponse.json({ error: "Ticker not found" }, { status: 404 });
  }

  return NextResponse.json({
    ticker:        q.symbol,
    name:          q.name,
    price:         q.price,
    change:        q.change,
    changePercent: q.changesPercentage,
    volume:        q.volume,
    marketCap:     q.marketCap,
    pe:            q.pe,
    high52:        q.yearHigh,
    low52:         q.yearLow,
  });
}
