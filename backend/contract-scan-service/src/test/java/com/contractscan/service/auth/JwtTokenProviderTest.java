package com.contractscan.service.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("JwtTokenProvider")
class JwtTokenProviderTest {

    private JwtTokenProvider tokenProvider;

    private static final String SECRET = "test-secret-key-that-is-long-enough-for-hmac-sha256-algorithm-minimum-32-bytes";
    private static final long ACCESS_EXPIRATION = 900_000L; // 15 min
    private static final long REFRESH_EXPIRATION = 604_800_000L; // 7 days
    private static final String USER_ID = "user-uuid-001";
    private static final String EMAIL = "test@example.com";

    @BeforeEach
    void setUp() {
        tokenProvider = new JwtTokenProvider(SECRET, ACCESS_EXPIRATION, REFRESH_EXPIRATION);
    }

    @Nested
    @DisplayName("generateAccessToken")
    class GenerateAccessTokenTests {

        @Test
        @DisplayName("generates non-null non-empty token")
        void shouldGenerateToken() {
            String token = tokenProvider.generateAccessToken(USER_ID, EMAIL);
            assertThat(token).isNotBlank();
        }

        @Test
        @DisplayName("generated token is valid")
        void shouldBeValid() {
            String token = tokenProvider.generateAccessToken(USER_ID, EMAIL);
            assertThat(tokenProvider.validateToken(token)).isTrue();
        }

        @Test
        @DisplayName("generated token contains user ID as subject")
        void shouldContainUserId() {
            String token = tokenProvider.generateAccessToken(USER_ID, EMAIL);
            assertThat(tokenProvider.getUserIdFromToken(token)).isEqualTo(USER_ID);
        }

        @Test
        @DisplayName("generated token contains email claim")
        void shouldContainEmail() {
            String token = tokenProvider.generateAccessToken(USER_ID, EMAIL);
            assertThat(tokenProvider.getEmailFromToken(token)).isEqualTo(EMAIL);
        }
    }

    @Nested
    @DisplayName("generateRefreshToken")
    class GenerateRefreshTokenTests {

        @Test
        @DisplayName("generates UUID string")
        void shouldGenerateUuid() {
            String token = tokenProvider.generateRefreshToken();
            assertThat(token).isNotBlank();
            assertThat(token).matches("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}");
        }

        @Test
        @DisplayName("generates unique tokens each call")
        void shouldBeUnique() {
            String token1 = tokenProvider.generateRefreshToken();
            String token2 = tokenProvider.generateRefreshToken();
            assertThat(token1).isNotEqualTo(token2);
        }
    }

    @Nested
    @DisplayName("validateToken")
    class ValidateTokenTests {

        @Test
        @DisplayName("returns false for tampered token")
        void shouldRejectTamperedToken() {
            String token = tokenProvider.generateAccessToken(USER_ID, EMAIL);
            String tampered = token.substring(0, token.length() - 4) + "xxxx";
            assertThat(tokenProvider.validateToken(tampered)).isFalse();
        }

        @Test
        @DisplayName("returns false for empty string")
        void shouldRejectEmptyString() {
            assertThat(tokenProvider.validateToken("")).isFalse();
        }

        @Test
        @DisplayName("returns false for garbage input")
        void shouldRejectGarbage() {
            assertThat(tokenProvider.validateToken("not.a.jwt.token")).isFalse();
        }
    }

    @Test
    @DisplayName("getRefreshTokenExpirationMs returns configured value")
    void shouldReturnConfiguredExpiration() {
        assertThat(tokenProvider.getRefreshTokenExpirationMs()).isEqualTo(REFRESH_EXPIRATION);
    }
}
