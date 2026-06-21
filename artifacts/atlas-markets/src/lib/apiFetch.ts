/**
 * Authenticated fetch helper. Reads the Supabase session token and injects
 * `Authorization: Bearer <token>` when a valid session exists. Falls back to
 * unauthenticated for requests that don't require auth (e.g. /api/dashboard).
 */
import { createSupabaseBrowserClient, supabaseBrowserConfigured } from "@/lib/supabase/client";

async function getAccessToken(): Promise<string | null> {
  if (!supabaseBrowserConfigured) return null;
  try {
    const supabase = createSupabaseBrowserClient();
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/**
 * `apiFetch` is a drop-in replacement for `fetch` that automatically injects
 * the Supabase Bearer token.  Use it for any API call that may require auth.
 */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
