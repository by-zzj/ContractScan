package com.contractscan.web.security;

import com.contractscan.service.ratelimit.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class RateLimitInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(RateLimitInterceptor.class);

    private static final int AUTHENTICATED_MAX_REQUESTS = 100;
    private static final int UNAUTHENTICATED_MAX_REQUESTS = 30;
    private static final int WINDOW_SECONDS = 60;

    private final RateLimitService rateLimitService;

    public RateLimitInterceptor(RateLimitService rateLimitService) {
        this.rateLimitService = rateLimitService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response,
                             Object handler) throws Exception {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String key;
        int maxRequests;

        if (authentication != null && authentication.isAuthenticated()
                && authentication.getPrincipal() instanceof String userId) {
            key = "user:" + userId;
            maxRequests = AUTHENTICATED_MAX_REQUESTS;
        } else {
            String ip = getClientIp(request);
            key = "ip:" + ip;
            maxRequests = UNAUTHENTICATED_MAX_REQUESTS;
        }

        if (!rateLimitService.tryConsume(key, maxRequests, WINDOW_SECONDS)) {
            log.warn("Rate limit exceeded for key={}", key);
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"code\":429,\"message\":\"请求过于频繁，请稍后重试\"}");
            return false;
        }

        return true;
    }

    /**
     * Returns the client IP address.
     * Uses request.getRemoteAddr() which is the only trustworthy source.
     * If behind a reverse proxy, configure server.forward-headers-strategy and
     * register ForwardedHeaderFilter instead of trusting X-Forwarded-For directly.
     */
    private String getClientIp(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
