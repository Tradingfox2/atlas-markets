import { NextRequest, NextResponse } from "next/server";
import { runUniversePrecompute } from "@/lib/fmp/precompute";

/**
 * Scheduled batch scorer. Protect with CRON_SECRET (Vercel Cron sends it as
 * `Authorization: Bearer <CRON_SECRET>`). Denies if the secret is unset so the
 * endpoint can't be abused to burn the FMP quota / Anthropic spend.
 */
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runUniversePrecompute();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Precompute failed" }, { status: 500 });
  }
}
