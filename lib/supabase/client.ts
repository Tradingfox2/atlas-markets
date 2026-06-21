/**
 * Browser Supabase client for Client Components. Reads the public env vars
 * (NEXT_PUBLIC_*). createBrowserClient is safe to call repeatedly — it returns a
 * shared singleton internally.
 */
import { createBrowserClient } from "@supabase/ssr";

export const supabaseBrowserConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
