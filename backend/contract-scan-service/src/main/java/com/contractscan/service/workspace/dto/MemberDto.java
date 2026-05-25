package com.contractscan.service.workspace.dto;

public record MemberDto(
        String userId,
        String email,
        String fullName,
        String avatarUrl,
        String role,
        String joinedAt
) {}
