import { describe, test, expect, beforeEach, vi } from "vitest";
import { checkRateLimit, rateLimiterHeaders } from "./rate-limiter";

// Access internal buckets for testing
const buckets = new Map<string, { count: number; resetAt: number }>();

// We test checkRateLimit by calling it directly

describe("checkRateLimit", () => {
  test("allows requests within the limit", () => {
    for (let i = 0; i < 5; i++) {
      const result = checkRateLimit("test-key-1", { limit: 10, windowSeconds: 60 });
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9 - i);
    }
  });

  test("blocks requests after exceeding the limit", () => {
    const key = "test-key-block";
    for (let i = 0; i < 3; i++) {
      const result = checkRateLimit(key, { limit: 3, windowSeconds: 60 });
      expect(result.allowed).toBe(true);
    }
    const blocked = checkRateLimit(key, { limit: 3, windowSeconds: 60 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  test("different keys have independent limits", () => {
    const keyA = "user-a";
    const keyB = "user-b";

    // Exhaust keyA
    for (let i = 0; i < 2; i++) {
      checkRateLimit(keyA, { limit: 2, windowSeconds: 60 });
    }
    const blockedA = checkRateLimit(keyA, { limit: 2, windowSeconds: 60 });
    expect(blockedA.allowed).toBe(false);

    // keyB should still be allowed
    const allowedB = checkRateLimit(keyB, { limit: 2, windowSeconds: 60 });
    expect(allowedB.allowed).toBe(true);
  });

  test("resets after the window expires", async () => {
    const key = "test-key-reset";
    // Exhaust the limit with a 1-second window
    for (let i = 0; i < 2; i++) {
      checkRateLimit(key, { limit: 2, windowSeconds: 1 });
    }
    const blocked = checkRateLimit(key, { limit: 2, windowSeconds: 1 });
    expect(blocked.allowed).toBe(false);

    // Wait for window to expire
    await new Promise((r) => setTimeout(r, 1100));

    const allowed = checkRateLimit(key, { limit: 2, windowSeconds: 1 });
    expect(allowed.allowed).toBe(true);
    expect(allowed.remaining).toBe(1);
  }, 3000);

  test("returns correct remaining count", () => {
    const key = "test-remaining";
    const r1 = checkRateLimit(key, { limit: 5, windowSeconds: 60 });
    expect(r1.remaining).toBe(4);

    const r2 = checkRateLimit(key, { limit: 5, windowSeconds: 60 });
    expect(r2.remaining).toBe(3);

    const r3 = checkRateLimit(key, { limit: 5, windowSeconds: 60 });
    expect(r3.remaining).toBe(2);
  });

  test("resetAt is in the future", () => {
    const result = checkRateLimit("test-reset-at", { limit: 10, windowSeconds: 60 });
    expect(result.resetAt).toBeGreaterThan(Date.now());
    expect(result.resetAt).toBeLessThanOrEqual(Date.now() + 60 * 1000 + 100);
  });
});

describe("rateLimiterHeaders", () => {
  test("generates correct header values", () => {
    const resetAt = Math.ceil((Date.now() + 60000) / 1000);
    const result = { allowed: true, remaining: 5, resetAt: resetAt * 1000 };
    const headers = rateLimiterHeaders(result);
    expect(headers["X-RateLimit-Remaining"]).toBe("5");
    expect(headers["X-RateLimit-Reset"]).toBe(String(resetAt));
  });
});
