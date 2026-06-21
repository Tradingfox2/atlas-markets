/**
 * Per-tier rate limiting + global monthly spend ceiling for the Claude analysis
 * endpoint. This is the #1 financial control (see RESEARCH.md §3.4 / §7.6):
 * uncapped AI usage is the largest single cost risk.
 *
 * Backed by Upstash Redis when configured (shared across all instances), with an
 * in-process Map fallback for local dev without credentials. See lib/redis.ts.
 */
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

export type Tier = 1 | 2 | 3;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Epoch ms when the current window resets. */
  resetAt: number;
  reason?: "rate_limited" | "monthly_ceiling";
}

/** Daily per-identity analysis caps, per RESEARCH.md §3.4. */
const DAILY_LIMITS: Record<Tier, number> = { 1: 5, 2: 100, 3: 1000 };

/**
 * Hard global ceiling on analyses per calendar month across ALL users — the
 * backstop against a runaway Anthropic bill. Tune to your monthly API budget:
 * ceiling = budget / blended-cost-per-analysis.
 */
const MONTHLY_ANALYSIS_CEILING =
  Number(process.env.ATLAS_MONTHLY_ANALYSIS_CEILING) || 50_000;

const DAY_MS = 24 * 60 * 60 * 1000;

// ── Upstash path ────────────────────────────────────────────────────────────

const limiters = redis
  ? ({
      1: new Ratelimit({ redis, prefix: "atlas:rl:1", analytics: true, limiter: Ratelimit.slidingWindow(DAILY_LIMITS[1], "1 d") }),
      2: new Ratelimit({ redis, prefix: "atlas:rl:2", analytics: true, limiter: Ratelimit.slidingWindow(DAILY_LIMITS[2], "1 d") }),
      3: new Ratelimit({ redis, prefix: "atlas:rl:3", analytics: true, limiter: Ratelimit.slidingWindow(DAILY_LIMITS[3], "1 d") }),
    } as Record<Tier, Ratelimit>)
  : null;

function endOfMonth(): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1);
}

/** Increment and check the global monthly counter in Redis. */
async function withinMonthlyCeiling(): Promise<boolean> {
  if (!redis) return true;
  const month = new Date().toISOString().slice(0, 7); // YYYY-MM
  const key = `atlas:monthly:${month}`;
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, 60 * 60 * 24 * 32); // auto-clean ~32 days later
  }
  return count <= MONTHLY_ANALYSIS_CEILING;
}

// ── In-memory fallback ──────────────────────────────────────────────────────

interface Window {
  count: number;
  resetAt: number;
}
const dailyBuckets = new Map<string, Window>();
let monthlyMem: Window = { count: 0, resetAt: endOfMonth() };

function consumeInMemory(identity: string, tier: Tier): RateLimitResult {
  const now = Date.now();

  if (now >= monthlyMem.resetAt) monthlyMem = { count: 0, resetAt: endOfMonth() };
  if (monthlyMem.count >= MONTHLY_ANALYSIS_CEILING) {
    return { allowed: false, limit: DAILY_LIMITS[tier], remaining: 0, resetAt: monthlyMem.resetAt, reason: "monthly_ceiling" };
  }

  const limit = DAILY_LIMITS[tier];
  const key = `${tier}:${identity}`;
  let bucket = dailyBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + DAY_MS };
    dailyBuckets.set(key, bucket);
  }
  if (bucket.count >= limit) {
    return { allowed: false, limit, remaining: 0, resetAt: bucket.resetAt, reason: "rate_limited" };
  }

  bucket.count += 1;
  monthlyMem.count += 1;
  return { allowed: true, limit, remaining: limit - bucket.count, resetAt: bucket.resetAt };
}

// ── Public API ──────────────────────────────────────────────────────────────

/**
 * Check (and, if allowed, consume) one analysis credit for `identity` at `tier`.
 * Call this exactly once per chargeable analysis — cache hits should NOT call it.
 */
export async function consumeAnalysisCredit(identity: string, tier: Tier): Promise<RateLimitResult> {
  if (!limiters) return consumeInMemory(identity, tier);

  const res = await limiters[tier].limit(identity);
  if (!res.success) {
    return { allowed: false, limit: res.limit, remaining: 0, resetAt: res.reset, reason: "rate_limited" };
  }
  if (!(await withinMonthlyCeiling())) {
    return { allowed: false, limit: res.limit, remaining: res.remaining, resetAt: endOfMonth(), reason: "monthly_ceiling" };
  }
  return { allowed: true, limit: res.limit, remaining: res.remaining, resetAt: res.reset };
}
