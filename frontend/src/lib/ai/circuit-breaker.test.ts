import { describe, it, expect, vi, beforeEach } from "vitest";
import { CircuitBreaker } from "@/lib/ai/circuit-breaker";

describe("CircuitBreaker", () => {
  let breaker: CircuitBreaker;

  beforeEach(() => {
    breaker = new CircuitBreaker({ threshold: 2, resetMs: 100 });
  });

  it("starts in closed state", () => {
    expect(breaker.getState()).toBe("closed");
  });

  it("successfully executes a function", async () => {
    const fn = vi.fn().mockResolvedValue("result");
    const result = await breaker.call(fn);
    expect(result).toBe("result");
    expect(breaker.getState()).toBe("closed");
  });

  it("opens circuit after threshold failures", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("fail"));

    await expect(breaker.call(failing)).rejects.toThrow("fail");
    expect(breaker.getState()).toBe("closed");

    await expect(breaker.call(failing)).rejects.toThrow("fail");
    expect(breaker.getState()).toBe("open");
  });

  it("throws when circuit is open", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("fail"));

    await expect(breaker.call(failing)).rejects.toThrow("fail");
    await expect(breaker.call(failing)).rejects.toThrow("fail");

    await expect(breaker.call(vi.fn())).rejects.toThrow("Circuit breaker is open");
  });

  it("resets to half-open after reset timeout", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("fail"));

    await expect(breaker.call(failing)).rejects.toThrow("fail");
    await expect(breaker.call(failing)).rejects.toThrow("fail");
    expect(breaker.getState()).toBe("open");

    await new Promise((r) => setTimeout(r, 120));
    expect(breaker.getState()).toBe("half-open");
  });

  it("closes after success in half-open state", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("fail"));
    await expect(breaker.call(failing)).rejects.toThrow("fail");
    await expect(breaker.call(failing)).rejects.toThrow("fail");

    await new Promise((r) => setTimeout(r, 120));
    expect(breaker.getState()).toBe("half-open");

    const success = vi.fn().mockResolvedValue("ok");
    const result = await breaker.call(success);
    expect(result).toBe("ok");
    expect(breaker.getState()).toBe("closed");
  });

  it("re-opens on failure in half-open state", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("fail"));
    await expect(breaker.call(failing)).rejects.toThrow("fail");
    await expect(breaker.call(failing)).rejects.toThrow("fail");

    await new Promise((r) => setTimeout(r, 120));
    expect(breaker.getState()).toBe("half-open");

    await expect(breaker.call(failing)).rejects.toThrow("fail");
    expect(breaker.getState()).toBe("open");
  });
});
