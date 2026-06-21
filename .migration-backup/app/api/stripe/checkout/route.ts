import { NextRequest, NextResponse } from "next/server";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { createSupabaseServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { PRICE_BY_TIER } from "@/lib/tiers";

/**
 * Creates a Stripe Checkout session (subscription) for the signed-in user to
 * upgrade to a paid tier. The user id is stamped onto the session + subscription
 * metadata so the webhook can map the resulting subscription back to the profile.
 */
export async function POST(req: NextRequest) {
  if (!stripeConfigured || !stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  }

  const { tier } = await req.json().catch(() => ({ tier: undefined }));
  if (tier !== 2 && tier !== 3) {
    return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
  }
  const price = PRICE_BY_TIER[tier as 2 | 3];
  if (!price) {
    return NextResponse.json({ error: "Price not configured" }, { status: 503 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  const origin = req.headers.get("origin") ?? new URL(req.url).origin;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    customer: profile?.stripe_customer_id ?? undefined,
    customer_email: profile?.stripe_customer_id ? undefined : user.email ?? undefined,
    client_reference_id: user.id,
    metadata: { supabase_user_id: user.id, tier: String(tier) },
    subscription_data: { metadata: { supabase_user_id: user.id } },
    success_url: `${origin}/?upgraded=1`,
    cancel_url: `${origin}/pricing?canceled=1`,
  });

  return NextResponse.json({ url: session.url });
}
