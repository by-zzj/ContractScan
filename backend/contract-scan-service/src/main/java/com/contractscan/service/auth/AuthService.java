package com.contractscan.service.auth;

import com.contractscan.domain.entity.Profile;
import com.contractscan.service.auth.dto.LoginResult;
import com.contractscan.service.auth.dto.TokenPair;
import com.contractscan.service.auth.dto.UserDto;

public interface AuthService {

    Profile register(String email, String password, String fullName, String language);

    LoginResult login(String email, String password);

    /**
     * Handle OAuth2/Social login.
     * Finds existing profile by OAuth provider+id, or by email (link), or creates new.
     */
    LoginResult handleOAuthLogin(String provider, String providerId,
                                 String email, String name, String avatarUrl);

    TokenPair refreshAccessToken(String refreshToken);

    void logout(String userId, String refreshToken);

    UserDto getCurrentUser(String userId);
}
