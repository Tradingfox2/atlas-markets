/**
 * Server-side auth context. Resolves the caller's identity and tier from the
 * Supabase session — the TRUSTED source (replaces the client-supplied
 * x-atlas-tier header). `profiles.tier` is not user-writable (RLS), so a user
 * cannot escalate their own tier.
 *
 * Degrades gracefully: if Supabase is not configured or there is no session,
 * the caller is treated as anonymous / Free (tier 1).
 */
import { createSupabaseServerClient, supabaseConfigured } from "./supabase/server";
import type { Tier } from "./rateLimit";

export interface AuthContext {
  userId: string | null;
  tier: Tier;
}

export async function getAuthContext(): Promise<AuthContext> {
  if (!supabaseConfigured) return { userId: null, tier: 1 };

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { userId: null, tier: 1 };

  const { data } = await supabase
    .from("profiles")
    .select("tier")
    .eq("id", user.id)
    .single();

  const tier: Tier = data?.tier === 2 || data?.tier === 3 ? data.tier : 1;
  return { userId: user.id, tier };
}
