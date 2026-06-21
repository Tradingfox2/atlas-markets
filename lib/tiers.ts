/**
 * Mapping between Atlas tiers and Stripe price IDs. Price IDs live in env
 * (they are not secret) so test vs live can swap without code changes.
 */
import type { Tier } from "./rateLimit";

/** Paid tiers → their Stripe price ID. */
export const PRICE_BY_TIER: Record<2 | 3, string | undefined> = {
  2: process.env.STRIPE_PRICE_PLUS,
  3: process.env.STRIPE_PRICE_PRO,
};

/** Stripe price ID → Atlas tier. Unknown / absent price → Free (1). */
export function tierForPrice(priceId: string | undefined | null): Tier {
  if (priceId && priceId === process.env.STRIPE_PRICE_PRO) return 3;
  if (priceId && priceId === process.env.STRIPE_PRICE_PLUS) return 2;
  return 1;
}
