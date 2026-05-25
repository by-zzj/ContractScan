package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.domain.entity.StripeEvent;
import com.contractscan.domain.mapper.StripeEventMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

@RestController
@RequestMapping("/api/webhooks/stripe")
public class StripeWebhookController {

    private static final Logger log = LoggerFactory.getLogger(StripeWebhookController.class);

    private final StripeEventMapper stripeEventMapper;
    private final String webhookSecret;

    public StripeWebhookController(StripeEventMapper stripeEventMapper,
                                   @Value("${stripe.webhook-secret}") String webhookSecret) {
        this.stripeEventMapper = stripeEventMapper;
        this.webhookSecret = webhookSecret;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Void>> handleWebhook(
            @RequestHeader("Stripe-Signature") String signature,
            @RequestBody String payload) {

        StripeEvent event = new StripeEvent();
        event.setEventType("webhook");
        event.setEventData(payload);
        event.setCreatedAt(LocalDateTime.now());
        stripeEventMapper.insert(event);

        log.info("Received Stripe webhook: signature={}", signature.substring(0, Math.min(20, signature.length())));

        // TODO: Verify Stripe webhook signature
        // TODO: Process subscription events (checkout.session.completed, customer.subscription.updated, etc.)

        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
