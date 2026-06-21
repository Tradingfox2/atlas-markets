/**
 * Per-request Supabase server client for Route Handlers / Server Components,
 * using the @supabase/ssr cookie pattern. Reads NEXT_PUBLIC_SUPABASE_URL +
 * NEXT_PUBLIC_SUPABASE_ANON_KEY. When those are absent the app degrades
 * gracefully (callers treat the user as anonymous / Free tier).
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const supabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component (no writable response). Safe to
            // ignore — the proxy refreshes sessions on navigations.
          }
        },
      },
    }
  );
}
