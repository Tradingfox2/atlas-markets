/**
 * 24h cache for completed analyses. An identical ticker analysed again within
 * the TTL is served at zero marginal Anthropic cost (RESEARCH.md §3.4 / §7.6 —
 * cuts AI COGS 40–60%).
 *
 * Backed by Upstash Redis when configured (shared across instances), with an
 * in-process Map fallback for local dev. See lib/redis.ts.
 */
import { redis } from "./redis";

const TTL_SECONDS = 24 * 60 * 60;
const prefix = (key: string) => `atlas:cache:${key}`;

// In-memory fallback
interface Entry<T> {
  value: T;
  expiresAt: number;
}
const store = new Map<string, Entry<unknown>>();

export async function getCached<T>(key: string): Promise<T | null> {
  if (redis) {
    // @upstash/redis transparently JSON-(de)serialises values.
    return (await redis.get<T>(prefix(key))) ?? null;
  }
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export async function setCached<T>(key: string, value: T): Promise<void> {
  if (redis) {
    await redis.set(prefix(key), value, { ex: TTL_SECONDS });
    return;
  }
  store.set(key, { value, expiresAt: Date.now() + TTL_SECONDS * 1000 });
}
