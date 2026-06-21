import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { createSupabaseAdminClient, supabaseAdminConfigured } from "@/lib/supabase/admin";
import { tierForPrice } from "@/lib/tiers";

/**
 * Stripe webhook — the ONLY place profiles.tier is changed (via the service-role
 * client, which bypasses RLS). Signature is verified against STRIPE_WEBHOOK_SECRET
 * before any action; tier upgrades are never trusted from the client.
 *
 * Local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`
 * (the CLI prints the signing secret to put in STRIPE_WEBHOOK_SECRET).
 */
export async function POST(req: NextRequest) {
  if (!stripeConfigured || !stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  const rawBody = await req.text(); // raw body required for signature verification

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!supabaseAdminConfigured) {
    return NextResponse.json({ error: "Admin DB not configured" }, { status: 503 });
  }
  const admin = createSupabaseAdminClient();

  async function syncSubscription(sub: Stripe.Subscription) {
    const priceId = sub.items.data[0]?.price?.id;
    const active = sub.status === "active" || sub.status === "trialing";
    const tier = active ? tierForPrice(priceId) : 1;
    const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const userId = sub.metadata?.supabase_user_id;

    const update = {
      tier,
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
    };

    if (userId) {
      await admin.from("profiles").update(update).eq("id", userId);
    } else {
      await admin.from("profiles").update(update).eq("stripe_customer_id", customerId);
    }
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(session.subscription as string);
          await syncSubscription(sub);
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook handler failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
