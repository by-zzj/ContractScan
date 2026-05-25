package com.contractscan.web.dto.response;

public record LoginResponse(
        String accessToken,
        String refreshToken,
        UserInfo user
) {
    public record UserInfo(String id, String email, String fullName) {}
}
