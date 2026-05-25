package com.contractscan.web.controller;

import com.contractscan.domain.entity.Profile;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.auth.ProfileService;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.web.security.JwtAuthFilter;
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

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProfileController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("ProfileController")
class ProfileControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean ProfileService profileService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean RateLimitService rateLimitService;

    private static final String USER_ID = "test-user-id";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("PUT /api/auth/profile")
    class UpdateProfileTests {

        @Test
        @DisplayName("returns updated profile on valid request")
        void shouldReturnUpdatedProfile() throws Exception {
            Profile profile = new Profile();
            profile.setId(USER_ID);
            profile.setEmail("test@test.com");
            profile.setFullName("Updated Name");
            profile.setAvatarUrl("https://example.com/avatar.png");
            profile.setLanguage("en-US");

            when(profileService.updateProfile(eq(USER_ID), eq("Updated Name"),
                    eq("https://example.com/avatar.png"), eq("en-US"))).thenReturn(profile);

            mockMvc.perform(put("/api/auth/profile")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"fullName":"Updated Name","avatarUrl":"https://example.com/avatar.png","language":"en-US"}
                                """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(USER_ID))
                    .andExpect(jsonPath("$.data.email").value("test@test.com"))
                    .andExpect(jsonPath("$.data.fullName").value("Updated Name"))
                    .andExpect(jsonPath("$.data.avatarUrl").value("https://example.com/avatar.png"))
                    .andExpect(jsonPath("$.data.language").value("en-US"));
        }

        @Test
        @DisplayName("returns 200 with partial update (only fullName)")
        void shouldAcceptPartialUpdate() throws Exception {
            Profile profile = new Profile();
            profile.setId(USER_ID);
            profile.setEmail("test@test.com");
            profile.setFullName("New Name");

            when(profileService.updateProfile(eq(USER_ID), eq("New Name"),
                    eq(null), eq(null))).thenReturn(profile);

            mockMvc.perform(put("/api/auth/profile")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"fullName":"New Name"}
                                """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.fullName").value("New Name"));
        }
    }

    @Nested
    @DisplayName("PUT /api/auth/password")
    class ChangePasswordTests {

        @Test
        @DisplayName("returns 200 on valid password change")
        void shouldChangePassword() throws Exception {
            mockMvc.perform(put("/api/auth/password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"oldPassword":"OldPass1!","newPassword":"NewPass1!"}
                                """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            verify(profileService).changePassword(USER_ID, "OldPass1!", "NewPass1!");
        }

        @Test
        @DisplayName("returns 400 when oldPassword is blank")
        void shouldReturnBadRequestForBlankOldPassword() throws Exception {
            mockMvc.perform(put("/api/auth/password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"oldPassword":"","newPassword":"NewPass1!"}
                                """))
                    .andExpect(status().isBadRequest());
        }

        @Test
        @DisplayName("returns 400 when newPassword is blank")
        void shouldReturnBadRequestForBlankNewPassword() throws Exception {
            mockMvc.perform(put("/api/auth/password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"oldPassword":"OldPass1!","newPassword":""}
                                """))
                    .andExpect(status().isBadRequest());
        }

        @Test
        @DisplayName("returns 401 when old password is wrong")
        void shouldReturnUnauthorizedForWrongOldPassword() throws Exception {
            com.contractscan.common.exception.AppException ex =
                    com.contractscan.common.exception.BusinessExceptions.unauthorized();
            doThrow(ex).when(profileService).changePassword(USER_ID, "WrongOldPass!", "NewPass1!");

            mockMvc.perform(put("/api/auth/password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"oldPassword":"WrongOldPass!","newPassword":"NewPass1!"}
                                """))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
        }
    }
}
