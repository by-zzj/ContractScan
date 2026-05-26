package com.contractscan.web.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;

/**
 * OAuth2 / OIDC Social Login configuration.
 *
 * Client registrations (Google, GitHub) are configured via
 * spring.security.oauth2.client.registration.* in application.yml.
 * Spring Boot auto-configures ClientRegistrationRepository
 * when spring-boot-starter-oauth2-client is on the classpath.
 *
 * The actual OAuth2 login filter chain integration is in
 * {@link com.contractscan.web.security.SecurityConfig}.
 * The post-login JWT issuance is handled by
 * {@link com.contractscan.web.security.OAuth2AuthenticationSuccessHandler}.
 */
@Configuration
@ConditionalOnProperty(prefix = "spring.security.oauth2.client", name = "enabled", havingValue = "true",
        matchIfMissing = true)
public class OAuth2Config {

    private static final Logger log = LoggerFactory.getLogger(OAuth2Config.class);

    public OAuth2Config() {
        log.info("OAuth2 social login enabled (Google + GitHub)");
    }
}
