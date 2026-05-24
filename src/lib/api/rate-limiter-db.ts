import { db } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";

interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export async function checkRateLimitDb(
  key: string,
  options: RateLimitOptions = { limit: 60, windowSeconds: 60 },
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = new Date(now - (now % (options.windowSeconds * 1000)));

  try {
    const result = await db
      .insert(rateLimits)
      .values({
        key,
        windowStart,
        count: 1,
      })
      .onConflictDoUpdate({
        target: [rateLimits.key, rateLimits.windowStart],
        set: { count: sql`${rateLimits.count} + 1` },
      })
      .returning({ count: rateLimits.count });

    const count = result[0]?.count ?? 0;
    const resetAt = windowStart.getTime() + options.windowSeconds * 1000;
    const remaining = Math.max(0, options.limit - count);

    return {
      allowed: count <= options.limit,
      remaining: count <= options.limit ? remaining : 0,
      resetAt,
    };
  } catch {
    // Fall open on DB error — don't block requests if rate limiter is down
    return { allowed: true, remaining: options.limit - 1, resetAt: now + options.windowSeconds * 1000 };
  }
}

export function rateLimiterHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.remaining + (result.allowed ? 0 : 1)),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}
