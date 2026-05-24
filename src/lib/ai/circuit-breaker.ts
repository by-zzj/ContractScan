// =============================================================================
// Circuit Breaker — Protects the AI service from cascading failures.
// =============================================================================

import type { CircuitBreakerState } from "@/types/ai";
import { CIRCUIT_BREAKER_THRESHOLD, CIRCUIT_BREAKER_RESET_MS } from "@/lib/constants";

interface CircuitBreakerConfig {
  threshold: number;
  resetMs: number;
}

export class CircuitBreaker {
  private state: CircuitBreakerState = "closed";
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly config: CircuitBreakerConfig;

  constructor(config?: Partial<CircuitBreakerConfig>) {
    this.config = {
      threshold: config?.threshold ?? CIRCUIT_BREAKER_THRESHOLD,
      resetMs: config?.resetMs ?? CIRCUIT_BREAKER_RESET_MS,
    };
  }

  getState(): CircuitBreakerState {
    if (this.state === "open") {
      const elapsed = Date.now() - this.lastFailureTime;
      if (elapsed >= this.config.resetMs) {
        this.state = "half-open";
      }
    }
    return this.state;
  }

  async call<T>(fn: () => Promise<T>): Promise<T> {
    const state = this.getState();

    if (state === "open") {
      throw new Error("Circuit breaker is open — AI service unavailable");
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    this.state = "closed";
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === "half-open" || this.failureCount >= this.config.threshold) {
      this.state = "open";
    }
  }
}
