package com.contractscan.web.controller;

import com.contractscan.service.auth.AuthService;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.service.auth.dto.LoginResult;
import com.contractscan.service.auth.dto.TokenPair;
import com.contractscan.service.auth.dto.UserDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("AuthController")
class AuthControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean AuthService authService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean RateLimitService rateLimitService;

    private static final String USER_ID = "test-user-id";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("POST /api/auth/register")
    class RegisterTests {

        @Test
        @DisplayName("returns 201 with tokens on successful registration")
        void shouldReturnCreated() throws Exception {
            when(authService.register(anyString(), anyString(), anyString(), any()))
                    .thenReturn(null);
            LoginResult loginResult = new LoginResult("access-token", "refresh-token",
                    new LoginResult.UserInfo("user-1", "test@test.com", "Test User"));
            when(authService.login(eq("test@test.com"), eq("Test1234!"))).thenReturn(loginResult);

            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"email":"test@test.com","password":"Test1234!","fullName":"Test User"}
                                """))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.accessToken").value("access-token"));
        }

        @Test
        @DisplayName("returns 400 when email is missing")
        void shouldReturnBadRequestForMissingEmail() throws Exception {
            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"password":"Test1234!","fullName":"Test User"}
                                """))
                    .andExpect(status().isBadRequest());
        }

        @Test
        @DisplayName("returns 400 when password is blank")
        void shouldReturnBadRequestForBlankPassword() throws Exception {
            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"email":"test@test.com","password":"","fullName":"Test User"}
                                """))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("POST /api/auth/login")
    class LoginTests {

        @Test
        @DisplayName("returns 200 with tokens on successful login")
        void shouldReturnOk() throws Exception {
            LoginResult loginResult = new LoginResult("access-token", "refresh-token",
                    new LoginResult.UserInfo("user-1", "test@test.com", "Test User"));
            when(authService.login("test@test.com", "Test1234!")).thenReturn(loginResult);

            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"email":"test@test.com","password":"Test1234!"}
                                """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.accessToken").value("access-token"))
                    .andExpect(jsonPath("$.data.refreshToken").value("refresh-token"))
                    .andExpect(jsonPath("$.data.user.email").value("test@test.com"));
        }
    }

    @Nested
    @DisplayName("POST /api/auth/refresh")
    class RefreshTests {

        @Test
        @DisplayName("returns new token pair on valid refresh token")
        void shouldReturnNewTokens() throws Exception {
            TokenPair pair = new TokenPair("new-access", "new-refresh");
            UserDto userDto = new UserDto("user-1", "test@test.com", "Test User", null, "zh-CN");

            when(authService.refreshAccessToken("valid-refresh-token")).thenReturn(pair);
            when(jwtTokenProvider.getUserIdFromToken("new-access")).thenReturn("user-1");
            when(authService.getCurrentUser("user-1")).thenReturn(userDto);

            mockMvc.perform(post("/api/auth/refresh")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"refreshToken":"valid-refresh-token"}
                                """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.accessToken").value("new-access"));
        }
    }
}
