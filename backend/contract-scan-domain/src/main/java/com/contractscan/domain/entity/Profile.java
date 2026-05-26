package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("profiles")
public class Profile {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    private String email;

    @TableField("password_hash")
    private String passwordHash;

    @TableField("full_name")
    private String fullName;

    @TableField("avatar_url")
    private String avatarUrl;

    @TableField("oauth_provider")
    private String oauthProvider;

    @TableField("oauth_provider_id")
    private String oauthProviderId;

    private String language;

    @TableField("email_verified_at")
    private LocalDateTime emailVerifiedAt;

    @TableField("refresh_token")
    private String refreshToken;

    @TableField("refresh_token_expires_at")
    private LocalDateTime refreshTokenExpiresAt;

    @TableField("onboarding_completed_at")
    private LocalDateTime onboardingCompletedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
