interface Entry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, Entry<unknown>>();

/** Returns value only if within TTL. Does NOT delete expired entries (cachePeek still works). */
export function cacheGet<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) return null;
  return entry.value as T;
}

/** Store a value with the given TTL in milliseconds. */
export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

/** Returns value regardless of TTL — used as a stale fallback. */
export function cachePeek<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  return entry.value as T;
}
