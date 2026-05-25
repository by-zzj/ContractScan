package com.contractscan.service.ratelimit;

import com.contractscan.domain.entity.RateLimit;
import com.contractscan.domain.mapper.RateLimitMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("RateLimitService")
class RateLimitServiceTest {

    @Mock
    RateLimitMapper rateLimitMapper;

    @InjectMocks
    RateLimitService rateLimitService;

    private static final String KEY = "user-001:scan";
    private static final int MAX_REQUESTS = 5;
    private static final int WINDOW_SECONDS = 60;

    @Nested
    @DisplayName("tryConsume")
    class TryConsumeTests {

        @Test
        @DisplayName("allows first request and creates rate limit record")
        void shouldAllowFirstRequestAndCreateRecord() {
            when(rateLimitMapper.incrementIfWithinLimit(anyString(), any(), anyInt())).thenReturn(0);
            when(rateLimitMapper.selectOne(any())).thenReturn(null);

            boolean result = rateLimitService.tryConsume(KEY, MAX_REQUESTS, WINDOW_SECONDS);

            assertThat(result).isTrue();

            ArgumentCaptor<RateLimit> captor = ArgumentCaptor.forClass(RateLimit.class);
            verify(rateLimitMapper).insert(captor.capture());

            RateLimit record = captor.getValue();
            assertThat(record.getRlKey()).isEqualTo(KEY);
            assertThat(record.getCount()).isEqualTo(1);
            assertThat(record.getWindowStart()).isNotNull();
            assertThat(record.getCreatedAt()).isNotNull();
        }

        @Test
        @DisplayName("allows request within window when under max")
        void shouldAllowWithinWindowUnderMax() {
            when(rateLimitMapper.incrementIfWithinLimit(anyString(), any(), anyInt())).thenReturn(1);

            boolean result = rateLimitService.tryConsume(KEY, MAX_REQUESTS, WINDOW_SECONDS);

            assertThat(result).isTrue();
        }

        @Test
        @DisplayName("denies request when at max within window")
        void shouldDenyWhenAtMaxWithinWindow() {
            RateLimit existing = new RateLimit();
            existing.setId(1L);
            existing.setRlKey(KEY);
            existing.setCount(MAX_REQUESTS);
            existing.setWindowStart(LocalDateTime.now().minusSeconds(30));

            when(rateLimitMapper.incrementIfWithinLimit(anyString(), any(), anyInt())).thenReturn(0);
            when(rateLimitMapper.selectOne(any())).thenReturn(existing);

            boolean result = rateLimitService.tryConsume(KEY, MAX_REQUESTS, WINDOW_SECONDS);

            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("allows request and starts new window when old window expired")
        void shouldStartNewWindowWhenOldExpired() {
            when(rateLimitMapper.incrementIfWithinLimit(anyString(), any(), anyInt())).thenReturn(0);
            when(rateLimitMapper.selectOne(any())).thenReturn(null);

            boolean result = rateLimitService.tryConsume(KEY, MAX_REQUESTS, WINDOW_SECONDS);

            assertThat(result).isTrue();
            verify(rateLimitMapper).insert(any(RateLimit.class));
        }
    }
}
