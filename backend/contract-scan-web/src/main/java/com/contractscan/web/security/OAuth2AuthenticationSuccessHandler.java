package com.contractscan.web.security;

import com.contractscan.service.auth.AuthService;
import com.contractscan.service.auth.dto.LoginResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuth2AuthenticationSuccessHandler.class);

    private final AuthService authService;
    private final String frontendUrl;

    public OAuth2AuthenticationSuccessHandler(@Lazy AuthService authService,
                                               @Value("${app.url:http://localhost:3000}") String frontendUrl) {
        this.authService = authService;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        OAuth2AuthenticationToken token = (OAuth2AuthenticationToken) authentication;
        String provider = token.getAuthorizedClientRegistrationId();
        OAuth2User oAuth2User = token.getPrincipal();

        String email = getAttribute(oAuth2User, "email");
        String name = getAttribute(oAuth2User, "name");
        String avatarUrl = getAttribute(oAuth2User, "picture", "avatar_url");
        String providerId = extractProviderId(oAuth2User, provider);

        if (email == null || email.isBlank()) {
            log.error("OAuth2 login failed: no email from provider={}", provider);
            response.sendRedirect(frontendUrl + "/login?error=no_email");
            return;
        }

        log.info("OAuth2 login success: provider={}, email={}", provider, email);

        try {
            LoginResult result = authService.handleOAuthLogin(
                    provider, providerId, email,
                    name != null ? name : email,
                    avatarUrl);

            String redirectUrl = String.format("%s/auth/callback?access_token=%s&refresh_token=%s",
                    frontendUrl,
                    result.accessToken(),
                    result.refreshToken());
            response.sendRedirect(redirectUrl);
        } catch (Exception e) {
            log.error("OAuth2 login error: provider={}, email={}", provider, email, e);
            response.sendRedirect(frontendUrl + "/login?error=oauth_failed");
        }
    }

    private String getAttribute(OAuth2User oAuth2User, String... keys) {
        for (String key : keys) {
            Object value = oAuth2User.getAttribute(key);
            if (value instanceof String s && !s.isBlank()) {
                return s;
            }
        }
        return null;
    }

    private String extractProviderId(OAuth2User oAuth2User, String provider) {
        if ("github".equals(provider)) {
            Object id = oAuth2User.getAttribute("id");
            return id != null ? String.valueOf(id) : null;
        }
        // Default: sub claim for Google / OIDC
        return oAuth2User.getAttribute("sub");
    }
}
