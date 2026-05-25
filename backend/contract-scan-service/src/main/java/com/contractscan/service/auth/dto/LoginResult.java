package com.contractscan.service.auth.dto;

public record LoginResult(
        String accessToken,
        String refreshToken,
        UserInfo user
) {
    public record UserInfo(String id, String email, String fullName) {}
}
