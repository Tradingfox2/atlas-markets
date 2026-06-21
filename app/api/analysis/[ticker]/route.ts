import { NextRequest, NextResponse } from "next/server";
import { runAnalysis } from "@/lib/atlasAgent";
import { consumeAnalysisCredit } from "@/lib/rateLimit";
import { getCached, setCached } from "@/lib/analysisCache";
import { getAuthContext } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;

  if (!ticker || !/^[A-Za-z0-9.]{1,10}$/.test(ticker)) {
    return NextResponse.json({ error: "Invalid ticker" }, { status: 400 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY not configured" },
      { status: 503 }
    );
  }

  const key = ticker.toUpperCase();

  // Cache hits cost nothing — serve them without consuming the user's quota.
  const cached = await getCached<unknown>(key);
  if (cached) {
    return NextResponse.json(cached, { headers: { "X-Atlas-Cache": "HIT" } });
  }

  // Chargeable path: enforce per-tier daily limit + global monthly ceiling.
  // Tier + identity come from the trusted Supabase session, never the client.
  const { userId, tier } = await getAuthContext();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to run analyses", loginRequired: true },
      { status: 401 }
    );
  }
  const rl = await consumeAnalysisCredit(userId, tier);
  if (!rl.allowed) {
    const retryAfter = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    const status = rl.reason === "monthly_ceiling" ? 402 : 429;
    const error =
      rl.reason === "monthly_ceiling"
        ? "Monthly analysis ceiling reached. Try again next month."
        : "Daily analysis limit reached for your tier.";
    return NextResponse.json(
      { error },
      {
        status,
        headers: {
          "Retry-After": String(retryAfter),
          "X-RateLimit-Limit": String(rl.limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  try {
    const result = await runAnalysis(ticker);
    await setCached(key, result);
    return NextResponse.json(result, {
      headers: {
        "X-Atlas-Cache": "MISS",
        "X-RateLimit-Limit": String(rl.limit),
        "X-RateLimit-Remaining": String(rl.remaining),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
