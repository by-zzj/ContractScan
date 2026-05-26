package com.contractscan.service.auth.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.enums.SubscriptionStatus;
import com.contractscan.common.enums.SubscriptionTier;
import com.contractscan.common.enums.WorkspaceRole;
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
import com.contractscan.service.auth.AuthService;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.auth.dto.LoginResult;
import com.contractscan.service.auth.dto.TokenPair;
import com.contractscan.service.auth.dto.UserDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AuthServiceImpl implements AuthService {

    private final ProfileMapper profileMapper;
    private final WorkspaceMapper workspaceMapper;
    private final WorkspaceMemberMapper workspaceMemberMapper;
    private final SubscriptionMapper subscriptionMapper;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public AuthServiceImpl(ProfileMapper profileMapper,
                           WorkspaceMapper workspaceMapper,
                           WorkspaceMemberMapper workspaceMemberMapper,
                           SubscriptionMapper subscriptionMapper,
                           JwtTokenProvider jwtTokenProvider,
                           PasswordEncoder passwordEncoder,
                           AuditService auditService) {
        this.profileMapper = profileMapper;
        this.workspaceMapper = workspaceMapper;
        this.workspaceMemberMapper = workspaceMemberMapper;
        this.subscriptionMapper = subscriptionMapper;
        this.jwtTokenProvider = jwtTokenProvider;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Override
    @Transactional
    public Profile register(String email, String password, String fullName, String language) {
        Profile existing = profileMapper.selectOne(
                new LambdaQueryWrapper<Profile>().eq(Profile::getEmail, email));
        if (existing != null) {
            throw BusinessExceptions.conflict("该邮箱已注册");
        }

        String passwordHash = passwordEncoder.encode(password);
        String lang = language != null && !language.isBlank() ? language : "zh-CN";

        Profile profile = new Profile();
        profile.setEmail(email);
        profile.setPasswordHash(passwordHash);
        profile.setFullName(fullName);
        profile.setLanguage(lang);
        profileMapper.insert(profile);

        Workspace workspace = new Workspace();
        workspace.setName(fullName + " 的工作空间");
        workspace.setSlug(generateSlug(fullName, profile.getId()));
        workspaceMapper.insert(workspace);

        WorkspaceMember member = new WorkspaceMember();
        member.setWorkspaceId(workspace.getId());
        member.setUserId(profile.getId());
        member.setRole(WorkspaceRole.OWNER.name());
        member.setJoinedAt(LocalDateTime.now());
        workspaceMemberMapper.insert(member);

        Subscription subscription = new Subscription();
        subscription.setWorkspaceId(workspace.getId());
        subscription.setTier(SubscriptionTier.FREE.name());
        subscription.setStatus(SubscriptionStatus.ACTIVE.name());
        subscription.setCurrentPeriodStart(LocalDateTime.now());
        subscription.setCurrentPeriodEnd(LocalDateTime.now().plusMonths(1));
        subscriptionMapper.insert(subscription);

        auditService.log(workspace.getId(), profile.getId(), "user.registered",
                "user", profile.getEmail());

        return profile;
    }

    @Override
    public LoginResult login(String email, String password) {
        Profile profile = profileMapper.selectOne(
                new LambdaQueryWrapper<Profile>().eq(Profile::getEmail, email));
        if (profile == null || !passwordEncoder.matches(password, profile.getPasswordHash())) {
            throw BusinessExceptions.unauthorized();
        }

        String accessToken = jwtTokenProvider.generateAccessToken(profile.getId(), profile.getEmail());
        String refreshToken = jwtTokenProvider.generateRefreshToken();

        profile.setRefreshToken(refreshToken);
        profile.setRefreshTokenExpiresAt(
                LocalDateTime.now().plusSeconds(jwtTokenProvider.getRefreshTokenExpirationMs() / 1000));
        profileMapper.updateById(profile);

        auditService.log(null, profile.getId(), "user.login", "user", profile.getEmail());

        return new LoginResult(
                accessToken,
                refreshToken,
                new LoginResult.UserInfo(profile.getId(), profile.getEmail(), profile.getFullName())
        );
    }

    @Override
    @Transactional
    public TokenPair refreshAccessToken(String refreshToken) {
        Profile profile = profileMapper.selectOne(
                new LambdaQueryWrapper<Profile>().eq(Profile::getRefreshToken, refreshToken));
        if (profile == null
                || profile.getRefreshTokenExpiresAt() == null
                || profile.getRefreshTokenExpiresAt().isBefore(LocalDateTime.now())) {
            throw BusinessExceptions.unauthorized();
        }

        String newAccessToken = jwtTokenProvider.generateAccessToken(profile.getId(), profile.getEmail());
        String newRefreshToken = jwtTokenProvider.generateRefreshToken();

        profile.setRefreshToken(newRefreshToken);
        profile.setRefreshTokenExpiresAt(
                LocalDateTime.now().plusSeconds(jwtTokenProvider.getRefreshTokenExpirationMs() / 1000));
        profileMapper.updateById(profile);

        return new TokenPair(newAccessToken, newRefreshToken);
    }

    @Override
    @Transactional
    public LoginResult handleOAuthLogin(String provider, String providerId,
                                         String email, String name, String avatarUrl) {
        // 1. Try to find by OAuth provider + provider ID
        Profile profile = profileMapper.selectOne(
                new LambdaQueryWrapper<Profile>()
                        .eq(Profile::getOauthProvider, provider)
                        .eq(Profile::getOauthProviderId, providerId));

        if (profile != null) {
            // Existing OAuth user — update name/avatar if changed
            boolean updated = false;
            if (name != null && !name.equals(profile.getFullName())) {
                profile.setFullName(name);
                updated = true;
            }
            if (avatarUrl != null && !avatarUrl.equals(profile.getAvatarUrl())) {
                profile.setAvatarUrl(avatarUrl);
                updated = true;
            }
            if (updated) {
                profileMapper.updateById(profile);
            }
            return buildLoginResult(profile);
        }

        // 2. Try to find by email — link OAuth to existing account
        profile = profileMapper.selectOne(
                new LambdaQueryWrapper<Profile>().eq(Profile::getEmail, email));
        if (profile != null) {
            profile.setOauthProvider(provider);
            profile.setOauthProviderId(providerId);
            if (avatarUrl != null && profile.getAvatarUrl() == null) {
                profile.setAvatarUrl(avatarUrl);
            }
            profileMapper.updateById(profile);
            return buildLoginResult(profile);
        }

        // 3. Create new profile with OAuth info
        profile = new Profile();
        profile.setEmail(email);
        profile.setFullName(name != null ? name : email);
        profile.setAvatarUrl(avatarUrl);
        profile.setOauthProvider(provider);
        profile.setOauthProviderId(providerId);
        profile.setLanguage("zh-CN");
        profileMapper.insert(profile);

        // Create personal workspace
        Workspace workspace = new Workspace();
        workspace.setName(profile.getFullName() + " 的工作空间");
        workspace.setSlug(generateSlug(profile.getFullName(), profile.getId()));
        workspaceMapper.insert(workspace);

        WorkspaceMember member = new WorkspaceMember();
        member.setWorkspaceId(workspace.getId());
        member.setUserId(profile.getId());
        member.setRole(WorkspaceRole.OWNER.name());
        member.setJoinedAt(LocalDateTime.now());
        workspaceMemberMapper.insert(member);

        Subscription subscription = new Subscription();
        subscription.setWorkspaceId(workspace.getId());
        subscription.setTier(SubscriptionTier.FREE.name());
        subscription.setStatus(SubscriptionStatus.ACTIVE.name());
        subscription.setCurrentPeriodStart(LocalDateTime.now());
        subscription.setCurrentPeriodEnd(LocalDateTime.now().plusMonths(1));
        subscriptionMapper.insert(subscription);

        auditService.log(workspace.getId(), profile.getId(), "user.oauth_registered",
                "user", profile.getEmail());

        return buildLoginResult(profile);
    }

    private LoginResult buildLoginResult(Profile profile) {
        String accessToken = jwtTokenProvider.generateAccessToken(profile.getId(), profile.getEmail());
        String refreshToken = jwtTokenProvider.generateRefreshToken();

        profile.setRefreshToken(refreshToken);
        profile.setRefreshTokenExpiresAt(
                LocalDateTime.now().plusSeconds(jwtTokenProvider.getRefreshTokenExpirationMs() / 1000));
        profileMapper.updateById(profile);

        auditService.log(null, profile.getId(), "user.login.oauth", "user", profile.getEmail());

        return new LoginResult(
                accessToken,
                refreshToken,
                new LoginResult.UserInfo(profile.getId(), profile.getEmail(), profile.getFullName())
        );
    }

    @Override
    public void logout(String userId, String refreshToken) {
        Profile profile = profileMapper.selectById(userId);
        if (profile != null) {
            profile.setRefreshToken(null);
            profile.setRefreshTokenExpiresAt(null);
            profileMapper.updateById(profile);
        }

        auditService.log(null, userId, "user.logout", "user", "");
    }

    @Override
    public UserDto getCurrentUser(String userId) {
        Profile profile = profileMapper.selectById(userId);
        if (profile == null) {
            throw BusinessExceptions.notFound("用户");
        }
        return new UserDto(
                profile.getId(),
                profile.getEmail(),
                profile.getFullName(),
                profile.getAvatarUrl(),
                profile.getLanguage()
        );
    }

    private String generateSlug(String fullName, String profileId) {
        String base = fullName.replaceAll("[^a-zA-Z0-9\\u4e00-\\u9fa5]", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
        if (base.isEmpty()) {
            base = "workspace";
        }
        return base + "-" + profileId.substring(0, Math.min(8, profileId.length()));
    }
}
