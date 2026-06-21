/**
 * Service-role Supabase client. BYPASSES RLS — server-only, used by the Stripe
 * webhook to set profiles.tier (the one legitimate way tier ever changes).
 * Never import this into client code. Reads SUPABASE_SERVICE_ROLE_KEY (secret).
 */
import { createClient } from "@supabase/supabase-js";

export const supabaseAdminConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY;

export function createSupabaseAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
