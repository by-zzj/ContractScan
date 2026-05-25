package com.contractscan.service.auth;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.exception.AppException;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.mapper.ProfileMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private static final Logger log = LoggerFactory.getLogger(ProfileService.class);

    private final ProfileMapper profileMapper;
    private final PasswordEncoder passwordEncoder;

    public ProfileService(ProfileMapper profileMapper, PasswordEncoder passwordEncoder) {
        this.profileMapper = profileMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Profile updateProfile(String userId, String fullName, String avatarUrl, String language) {
        Profile profile = profileMapper.selectById(userId);
        if (profile == null) {
            throw BusinessExceptions.notFound("用户");
        }

        if (fullName != null && !fullName.isBlank()) {
            profile.setFullName(fullName);
        }
        if (avatarUrl != null) {
            profile.setAvatarUrl(avatarUrl);
        }
        if (language != null && !language.isBlank()) {
            profile.setLanguage(language);
        }

        profileMapper.updateById(profile);
        log.info("Profile updated for user: {}", userId);
        return profile;
    }

    @Transactional
    public void changePassword(String userId, String oldPassword, String newPassword) {
        Profile profile = profileMapper.selectById(userId);
        if (profile == null) {
            throw BusinessExceptions.notFound("用户");
        }

        if (!passwordEncoder.matches(oldPassword, profile.getPasswordHash())) {
            throw BusinessExceptions.unauthorized();
        }

        // Validate password strength
        if (newPassword.isBlank() || newPassword.length() < 8) {
            throw new AppException(400, "WEAK_PASSWORD", "密码长度至少为8个字符");
        }
        if (newPassword.equals(oldPassword)) {
            throw new AppException(400, "SAME_PASSWORD", "新密码不能与旧密码相同");
        }

        profile.setPasswordHash(passwordEncoder.encode(newPassword));
        profileMapper.updateById(profile);
        log.info("Password changed for user: {}", userId);
    }

    public Profile getById(String userId) {
        Profile profile = profileMapper.selectById(userId);
        if (profile == null) {
            throw BusinessExceptions.notFound("用户");
        }
        return profile;
    }
}
