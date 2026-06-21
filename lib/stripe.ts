/**
 * Server-side Stripe client. Reads STRIPE_SECRET_KEY (secret — server only).
 * No-ops gracefully when unset so the app still builds/runs without Stripe.
 */
import Stripe from "stripe";

export const stripeConfigured = !!process.env.STRIPE_SECRET_KEY;

export const stripe = stripeConfigured
  ? new Stripe(process.env.STRIPE_SECRET_KEY!)
  : null;
