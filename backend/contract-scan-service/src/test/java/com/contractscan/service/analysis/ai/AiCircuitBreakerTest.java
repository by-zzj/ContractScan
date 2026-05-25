package com.contractscan.service.analysis.ai;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("AiCircuitBreaker")
class AiCircuitBreakerTest {

    private AiCircuitBreaker circuitBreaker;
    private static final String PROVIDER = "deepseek";

    @BeforeEach
    void setUp() {
        circuitBreaker = new AiCircuitBreaker(5, 60_000);
    }

    @Nested
    @DisplayName("circuit states")
    class CircuitStateTests {

        @Test
        @DisplayName("allows requests when circuit is closed")
        void shouldAllowWhenClosed() {
            assertThat(circuitBreaker.allowRequest(PROVIDER)).isTrue();
        }

        @Test
        @DisplayName("opens circuit after threshold failures")
        void shouldOpenAfterThresholdFailures() {
            for (int i = 0; i < 5; i++) {
                circuitBreaker.recordFailure(PROVIDER);
            }
            assertThat(circuitBreaker.allowRequest(PROVIDER)).isFalse();
        }

        @Test
        @DisplayName("success resets failure count")
        void successShouldResetFailures() {
            circuitBreaker.recordFailure(PROVIDER);
            circuitBreaker.recordFailure(PROVIDER);
            circuitBreaker.recordSuccess(PROVIDER);

            for (int i = 0; i < 4; i++) {
                circuitBreaker.recordFailure(PROVIDER);
            }
            assertThat(circuitBreaker.allowRequest(PROVIDER)).isTrue();
        }

        @Test
        @DisplayName("each provider has independent circuit state")
        void shouldHaveIndependentStates() {
            for (int i = 0; i < 5; i++) {
                circuitBreaker.recordFailure("deepseek");
            }
            assertThat(circuitBreaker.allowRequest("deepseek")).isFalse();
            assertThat(circuitBreaker.allowRequest("claude")).isTrue();
        }
    }
}
