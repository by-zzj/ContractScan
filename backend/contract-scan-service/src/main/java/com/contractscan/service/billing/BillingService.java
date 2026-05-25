package com.contractscan.service.billing;

import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.entity.Subscription;
import com.contractscan.domain.mapper.ProfileMapper;
import com.contractscan.domain.mapper.SubscriptionMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Stub billing service. Returns mock Stripe checkout/portal URLs until
 * a full Stripe integration is implemented.
 */
@Service
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);

    private final ProfileMapper profileMapper;
    private final SubscriptionMapper subscriptionMapper;

    public BillingService(ProfileMapper profileMapper, SubscriptionMapper subscriptionMapper) {
        this.profileMapper = profileMapper;
        this.subscriptionMapper = subscriptionMapper;
    }

    public String createCheckoutSession(String userId, String priceId) {
        Profile profile = profileMapper.selectById(userId);
        if (profile == null) {
            throw BusinessExceptions.notFound("用户");
        }

        log.info("Creating mock checkout session for user: {}, priceId: {}", userId, priceId);

        // Return a mock Stripe Checkout URL
        String sessionId = "cs_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        return "https://checkout.stripe.com/mock/pay/" + sessionId + "?prefilled_email="
                + java.net.URLEncoder.encode(profile.getEmail(), java.nio.charset.StandardCharsets.UTF_8);
    }

    public String createCustomerPortal(String userId) {
        Profile profile = profileMapper.selectById(userId);
        if (profile == null) {
            throw BusinessExceptions.notFound("用户");
        }

        log.info("Creating mock customer portal for user: {}", userId);

        // Return a mock Stripe Customer Portal URL
        String sessionId = "bps_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        return "https://billing.stripe.com/mock/session/" + sessionId;
    }
}
