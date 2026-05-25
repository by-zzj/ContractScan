package com.contractscan.web.dto.request;

public record UpdateProfileRequest(
        String fullName,
        String avatarUrl,
        String language
) {}
