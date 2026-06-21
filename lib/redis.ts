/**
 * Shared Upstash Redis client. Connectionless HTTP/REST — safe for serverless.
 *
 * Reads UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (copy both from the
 * Upstash console → your database → "REST API"). When they are absent, the
 * rate limiter and cache fall back to in-process memory so local dev still works.
 */
import { Redis } from "@upstash/redis";

export const redisEnabled =
  !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN;

export const redis = redisEnabled ? Redis.fromEnv() : null;
