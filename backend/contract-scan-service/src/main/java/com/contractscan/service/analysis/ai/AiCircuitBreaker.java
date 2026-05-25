package com.contractscan.service.analysis.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class AiCircuitBreaker {

    private final int threshold;
    private final long resetMs;
    private final Map<String, CircuitState> states = new ConcurrentHashMap<>();

    public AiCircuitBreaker(
            @Value("${ai.circuit-breaker.threshold:5}") int threshold,
            @Value("${ai.circuit-breaker.reset-ms:60000}") long resetMs) {
        this.threshold = threshold;
        this.resetMs = resetMs;
    }

    public boolean allowRequest(String provider) {
        CircuitState state = states.computeIfAbsent(provider, k -> new CircuitState());
        if (state.isOpen()) {
            if (System.currentTimeMillis() - state.openedAt > resetMs) {
                state.halfOpen();
                return true;
            }
            return false;
        }
        return true;
    }

    public void recordSuccess(String provider) {
        CircuitState state = states.get(provider);
        if (state != null) {
            state.close();
        }
    }

    public void recordFailure(String provider) {
        CircuitState state = states.computeIfAbsent(provider, k -> new CircuitState());
        int failures = state.incrementFailures();
        if (failures >= threshold) {
            state.open();
        }
    }

    private static class CircuitState {
        enum Status { CLOSED, OPEN, HALF_OPEN }

        Status status = Status.CLOSED;
        AtomicInteger failureCount = new AtomicInteger(0);
        long openedAt;

        boolean isOpen() { return status == Status.OPEN; }

        void open() {
            status = Status.OPEN;
            openedAt = System.currentTimeMillis();
        }

        void halfOpen() {
            status = Status.HALF_OPEN;
        }

        void close() {
            status = Status.CLOSED;
            failureCount.set(0);
        }

        int incrementFailures() {
            return failureCount.incrementAndGet();
        }
    }
}
