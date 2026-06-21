import { getSupabaseSession } from "./supabase";

const BASE_URL = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "";

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let token: string | null = null;
  try {
    const session = await getSupabaseSession();
    token = session?.access_token ?? null;
  } catch { /* ignore */ }

  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  headers.set("Content-Type", "application/json");

  return fetch(`${BASE_URL}${path}`, { ...init, headers });
}

export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await apiFetch(path);
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    return null;
  }
}
