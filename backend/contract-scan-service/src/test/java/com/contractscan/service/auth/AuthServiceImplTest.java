package com.contractscan.service.auth;

import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.entity.Subscription;
import com.contractscan.domain.entity.Workspace;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.ProfileMapper;
import com.contractscan.domain.mapper.SubscriptionMapper;
import com.contractscan.domain.mapper.WorkspaceMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.service.audit.AuditService;
import com.contractscan.service.auth.dto.LoginResult;
import com.contractscan.service.auth.dto.TokenPair;
import com.contractscan.service.auth.dto.UserDto;
import com.contractscan.service.auth.impl.AuthServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuthServiceImpl")
class AuthServiceImplTest {

    @Mock ProfileMapper profileMapper;
    @Mock WorkspaceMapper workspaceMapper;
    @Mock WorkspaceMemberMapper workspaceMemberMapper;
    @Mock SubscriptionMapper subscriptionMapper;
    @Mock JwtTokenProvider jwtTokenProvider;
    @Mock PasswordEncoder passwordEncoder;
    @Mock AuditService auditService;

    @InjectMocks
    AuthServiceImpl authService;

    private static final String EMAIL = "test@example.com";
    private static final String PASSWORD = "Test1234!";
    private static final String HASHED_PASSWORD = "$2a$12$hashedpasswordvalue";
    private static final String USER_ID = "user-uuid-001";
    private static final String WORKSPACE_ID = "ws-uuid-001";
    private static final String ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiJ9.access";
    private static final String REFRESH_TOKEN = "550e8400-e29b-41d4-a716-446655440000";
    private static final String FULL_NAME = "Test User";

    @Nested
    @DisplayName("register")
    class RegisterTests {

        @Test
        @DisplayName("creates user, workspace, membership, and subscription in one transaction")
        void shouldCreateAllEntities() {
            when(profileMapper.selectOne(any())).thenReturn(null);
            when(passwordEncoder.encode(PASSWORD)).thenReturn(HASHED_PASSWORD);
            when(profileMapper.insert(any(Profile.class))).thenAnswer(inv -> {
                Profile p = inv.getArgument(0);
                p.setId(USER_ID);
                return 1;
            });
            when(workspaceMapper.insert(any(Workspace.class))).thenAnswer(inv -> {
                Workspace w = inv.getArgument(0);
                w.setId(WORKSPACE_ID);
                return 1;
            });

            authService.register(EMAIL, PASSWORD, FULL_NAME, "zh-CN");

            ArgumentCaptor<Profile> profileCaptor = ArgumentCaptor.forClass(Profile.class);
            verify(profileMapper).insert(profileCaptor.capture());
            Profile savedProfile = profileCaptor.getValue();
            assertThat(savedProfile.getEmail()).isEqualTo(EMAIL);
            assertThat(savedProfile.getPasswordHash()).isEqualTo(HASHED_PASSWORD);
            assertThat(savedProfile.getFullName()).isEqualTo(FULL_NAME);

            verify(workspaceMapper).insert(any(Workspace.class));
            verify(workspaceMemberMapper).insert(any(WorkspaceMember.class));
            verify(subscriptionMapper).insert(any(Subscription.class));
        }

        @Test
        @DisplayName("throws conflict when email already exists")
        void shouldThrowConflictOnDuplicateEmail() {
            Profile existing = new Profile();
            existing.setEmail(EMAIL);
            when(profileMapper.selectOne(any())).thenReturn(existing);

            assertThatThrownBy(() -> authService.register(EMAIL, PASSWORD, FULL_NAME, "zh-CN"))
                    .isInstanceOf(BusinessExceptions.conflict("").getClass());
        }

        @Test
        @DisplayName("defaults language to zh-CN when not specified")
        void shouldDefaultLanguage() {
            when(profileMapper.selectOne(any())).thenReturn(null);
            when(passwordEncoder.encode(PASSWORD)).thenReturn(HASHED_PASSWORD);
            when(profileMapper.insert(any(Profile.class))).thenAnswer(inv -> {
                Profile p = inv.getArgument(0);
                p.setId(USER_ID);
                return 1;
            });
            when(workspaceMapper.insert(any(Workspace.class))).thenAnswer(inv -> {
                Workspace w = inv.getArgument(0);
                w.setId(WORKSPACE_ID);
                return 1;
            });

            authService.register(EMAIL, PASSWORD, FULL_NAME, null);

            ArgumentCaptor<Profile> captor = ArgumentCaptor.forClass(Profile.class);
            verify(profileMapper).insert(captor.capture());
            assertThat(captor.getValue().getLanguage()).isEqualTo("zh-CN");
        }
    }

    @Nested
    @DisplayName("login")
    class LoginTests {

        @Test
        @DisplayName("returns tokens on successful login")
        void shouldReturnTokens() {
            Profile profile = createProfile();
            when(profileMapper.selectOne(any())).thenReturn(profile);
            when(passwordEncoder.matches(PASSWORD, HASHED_PASSWORD)).thenReturn(true);
            when(jwtTokenProvider.generateAccessToken(USER_ID, EMAIL)).thenReturn(ACCESS_TOKEN);
            when(jwtTokenProvider.generateRefreshToken()).thenReturn(REFRESH_TOKEN);
            when(jwtTokenProvider.getRefreshTokenExpirationMs()).thenReturn(604800000L);

            LoginResult result = authService.login(EMAIL, PASSWORD);

            assertThat(result.accessToken()).isEqualTo(ACCESS_TOKEN);
            assertThat(result.refreshToken()).isEqualTo(REFRESH_TOKEN);
            assertThat(result.user().id()).isEqualTo(USER_ID);
            assertThat(result.user().email()).isEqualTo(EMAIL);
            verify(profileMapper).updateById(profile);
        }

        @Test
        @DisplayName("throws unauthorized when password is wrong")
        void shouldThrowUnauthorizedOnWrongPassword() {
            Profile profile = createProfile();
            when(profileMapper.selectOne(any())).thenReturn(profile);
            when(passwordEncoder.matches(PASSWORD, HASHED_PASSWORD)).thenReturn(false);

            assertThatThrownBy(() -> authService.login(EMAIL, PASSWORD))
                    .isInstanceOf(BusinessExceptions.unauthorized().getClass());
        }

        @Test
        @DisplayName("throws unauthorized when user not found")
        void shouldThrowUnauthorizedWhenUserNotFound() {
            when(profileMapper.selectOne(any())).thenReturn(null);

            assertThatThrownBy(() -> authService.login(EMAIL, PASSWORD))
                    .isInstanceOf(BusinessExceptions.unauthorized().getClass());
        }
    }

    @Nested
    @DisplayName("refreshAccessToken")
    class RefreshTokenTests {

        @Test
        @DisplayName("returns new token pair on valid refresh token")
        void shouldRotateTokens() {
            Profile profile = createProfile();
            profile.setRefreshToken(REFRESH_TOKEN);
            profile.setRefreshTokenExpiresAt(LocalDateTime.now().plusDays(7));
            when(profileMapper.selectOne(any())).thenReturn(profile);
            when(jwtTokenProvider.generateAccessToken(USER_ID, EMAIL)).thenReturn("new.access.token");
            when(jwtTokenProvider.generateRefreshToken()).thenReturn("new-refresh-uuid");
            when(jwtTokenProvider.getRefreshTokenExpirationMs()).thenReturn(604800000L);

            TokenPair result = authService.refreshAccessToken(REFRESH_TOKEN);

            assertThat(result.accessToken()).isEqualTo("new.access.token");
            assertThat(result.refreshToken()).isEqualTo("new-refresh-uuid");
            verify(profileMapper).updateById(profile);
        }

        @Test
        @DisplayName("throws unauthorized when refresh token is expired")
        void shouldThrowUnauthorizedWhenExpired() {
            Profile profile = createProfile();
            profile.setRefreshToken(REFRESH_TOKEN);
            profile.setRefreshTokenExpiresAt(LocalDateTime.now().minusDays(1));
            when(profileMapper.selectOne(any())).thenReturn(profile);

            assertThatThrownBy(() -> authService.refreshAccessToken(REFRESH_TOKEN))
                    .isInstanceOf(BusinessExceptions.unauthorized().getClass());
        }
    }

    @Nested
    @DisplayName("getCurrentUser")
    class GetCurrentUserTests {

        @Test
        @DisplayName("returns user info when profile exists")
        void shouldReturnUserInfo() {
            Profile profile = createProfile();
            when(profileMapper.selectById(USER_ID)).thenReturn(profile);

            UserDto result = authService.getCurrentUser(USER_ID);

            assertThat(result.id()).isEqualTo(USER_ID);
            assertThat(result.email()).isEqualTo(EMAIL);
            assertThat(result.fullName()).isEqualTo(FULL_NAME);
        }

        @Test
        @DisplayName("throws notFound when profile does not exist")
        void shouldThrowNotFound() {
            when(profileMapper.selectById("nonexistent")).thenReturn(null);

            assertThatThrownBy(() -> authService.getCurrentUser("nonexistent"))
                    .isInstanceOf(BusinessExceptions.notFound("").getClass());
        }
    }

    private Profile createProfile() {
        Profile profile = new Profile();
        profile.setId(USER_ID);
        profile.setEmail(EMAIL);
        profile.setPasswordHash(HASHED_PASSWORD);
        profile.setFullName(FULL_NAME);
        profile.setLanguage("zh-CN");
        return profile;
    }
}
