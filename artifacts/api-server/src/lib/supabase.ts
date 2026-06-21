import { createClient } from "@supabase/supabase-js";

export function supabaseConfigured(): boolean {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function createSupabaseAdmin() {
  if (!supabaseConfigured()) throw new Error("Supabase not configured");
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

export async function getUserFromAuthHeader(authHeader: string | undefined) {
  if (!authHeader?.startsWith("Bearer ") || !supabaseConfigured()) return null;
  const token = authHeader.slice(7);
  const client = createSupabaseAdmin();
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}
