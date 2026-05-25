package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.SubscriptionStatus;
import com.contractscan.domain.entity.StripeEvent;
import com.contractscan.domain.entity.Subscription;
import com.contractscan.domain.mapper.StripeEventMapper;
import com.contractscan.domain.mapper.SubscriptionMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.net.Webhook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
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
    private final SubscriptionMapper subscriptionMapper;
    private final ObjectMapper objectMapper;
    private final String webhookSecret;

    public StripeWebhookController(StripeEventMapper stripeEventMapper,
                                   SubscriptionMapper subscriptionMapper,
                                   ObjectMapper objectMapper,
                                   @Value("${stripe.webhook-secret}") String webhookSecret) {
        this.stripeEventMapper = stripeEventMapper;
        this.subscriptionMapper = subscriptionMapper;
        this.objectMapper = objectMapper;
        this.webhookSecret = webhookSecret;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<Void>> handleWebhook(
            @RequestHeader("Stripe-Signature") String signature,
            @RequestBody String payload) {

        // Verify Stripe webhook signature
        com.stripe.model.Event stripeEvent;
        try {
            stripeEvent = Webhook.constructEvent(payload, signature, webhookSecret);
        } catch (SignatureVerificationException e) {
            log.error("Invalid Stripe webhook signature", e);
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(400, "INVALID_SIGNATURE", "无效的Webhook签名"));
        }

        // Idempotency: check if this event was already processed
        Long existing = stripeEventMapper.selectCount(
                new LambdaQueryWrapper<StripeEvent>()
                        .eq(StripeEvent::getStripeEventId, stripeEvent.getId()));
        if (existing > 0) {
            log.info("Duplicate Stripe event received, skipping: id={}", stripeEvent.getId());
            return ResponseEntity.ok(ApiResponse.ok(null));
        }

        // Store the event — UNIQUE constraint on stripe_event_id prevents duplicates
        StripeEvent event = new StripeEvent();
        event.setStripeEventId(stripeEvent.getId());
        event.setEventType(stripeEvent.getType());
        event.setRawBody(payload);
        event.setCreatedAt(LocalDateTime.now());
        try {
            stripeEventMapper.insert(event);
        } catch (org.springframework.dao.DuplicateKeyException e) {
            log.info("Duplicate Stripe event (concurrent), skipping: id={}", stripeEvent.getId());
            return ResponseEntity.ok(ApiResponse.ok(null));
        }

        log.info("Processing Stripe webhook: type={}, id={}", stripeEvent.getType(), stripeEvent.getId());

        // Process based on event type
        try {
            JsonNode root = objectMapper.readTree(payload);
            switch (stripeEvent.getType()) {
                case "checkout.session.completed":
                    handleCheckoutSessionCompleted(root);
                    break;
                case "customer.subscription.updated":
                    handleSubscriptionUpdated(root);
                    break;
                case "customer.subscription.deleted":
                    handleSubscriptionDeleted(root);
                    break;
                default:
                    log.info("Unhandled Stripe event type: {}", stripeEvent.getType());
                    return ResponseEntity.badRequest()
                            .body(ApiResponse.error(400, "UNHANDLED_EVENT",
                                    "未处理的事件类型: " + stripeEvent.getType()));
            }
        } catch (Exception e) {
            log.error("Error processing Stripe event: type={}, id={}", stripeEvent.getType(), stripeEvent.getId(), e);
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(400, "PROCESSING_ERROR", "事件处理失败"));
        }

        // Mark event as processed
        event.setProcessedAt(LocalDateTime.now());
        stripeEventMapper.updateById(event);

        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    private void handleCheckoutSessionCompleted(JsonNode root) {
        JsonNode object = root.path("data").path("object");
        String subscriptionId = object.path("subscription").asText(null);
        String customerId = object.path("customer").asText(null);
        String clientReferenceId = object.path("client_reference_id").asText(null);

        if (subscriptionId == null || subscriptionId.isEmpty()) {
            log.warn("checkout.session.completed: missing subscription ID, client_ref={}", clientReferenceId);
            return;
        }

        log.info("Checkout session completed: sub={}, customer={}, ref={}",
                subscriptionId, customerId, clientReferenceId);

        // Look up or create subscription
        Subscription sub = subscriptionMapper.selectOne(
                new LambdaQueryWrapper<Subscription>()
                        .eq(Subscription::getStripeSubscriptionId, subscriptionId));

        boolean isNew = (sub == null);
        if (isNew) {
            sub = new Subscription();
            sub.setStripeSubscriptionId(subscriptionId);
        }

        sub.setStripeCustomerId(customerId);
        sub.setStatus(SubscriptionStatus.ACTIVE.name());
        sub.setUpdatedAt(LocalDateTime.now());

        // workspace_id should be set from client_reference_id if available
        if (clientReferenceId != null && !clientReferenceId.isEmpty() && sub.getWorkspaceId() == null) {
            sub.setWorkspaceId(clientReferenceId);
        }

        if (isNew) {
            subscriptionMapper.insert(sub);
        } else {
            subscriptionMapper.updateById(sub);
        }
        log.info("Subscription upserted: id={}, stripeSub={}, status=ACTIVE",
                sub.getId(), subscriptionId);
    }

    private void handleSubscriptionUpdated(JsonNode root) {
        JsonNode object = root.path("data").path("object");
        String stripeSubscriptionId = object.path("id").asText();
        String status = object.path("status").asText();

        if (stripeSubscriptionId == null || stripeSubscriptionId.isEmpty()) {
            log.warn("customer.subscription.updated: missing subscription ID");
            return;
        }

        log.info("Subscription updated: sub={}, status={}", stripeSubscriptionId, status);

        Subscription sub = subscriptionMapper.selectOne(
                new LambdaQueryWrapper<Subscription>()
                        .eq(Subscription::getStripeSubscriptionId, stripeSubscriptionId));

        if (sub == null) {
            log.warn("Subscription not found for stripe subscription: {}", stripeSubscriptionId);
            return;
        }

        // Map Stripe status to our status
        switch (status) {
            case "active":
            case "trialing":
                sub.setStatus(SubscriptionStatus.ACTIVE.name());
                break;
            case "past_due":
                sub.setStatus(SubscriptionStatus.PAST_DUE.name());
                break;
            case "canceled":
            case "unpaid":
            case "incomplete_expired":
                sub.setStatus(SubscriptionStatus.CANCELED.name());
                break;
            default:
                sub.setStatus(SubscriptionStatus.ACTIVE.name());
        }

        // Update period dates
        Long currentPeriodStart = object.path("current_period_start").asLong();
        Long currentPeriodEnd = object.path("current_period_end").asLong();
        if (currentPeriodStart > 0) {
            sub.setCurrentPeriodStart(LocalDateTime.ofInstant(
                    Instant.ofEpochSecond(currentPeriodStart), ZoneId.systemDefault()));
        }
        if (currentPeriodEnd > 0) {
            sub.setCurrentPeriodEnd(LocalDateTime.ofInstant(
                    Instant.ofEpochSecond(currentPeriodEnd), ZoneId.systemDefault()));
        }

        // Track cancellation time
        if ("canceled".equals(status) || "unpaid".equals(status)) {
            Long canceledAt = object.path("canceled_at").asLong();
            if (canceledAt > 0) {
                sub.setCanceledAt(LocalDateTime.ofInstant(
                        Instant.ofEpochSecond(canceledAt), ZoneId.systemDefault()));
            }
        }

        sub.setUpdatedAt(LocalDateTime.now());
        subscriptionMapper.updateById(sub);
        log.info("Subscription updated in DB: id={}, status={}", sub.getId(), sub.getStatus());
    }

    private void handleSubscriptionDeleted(JsonNode root) {
        JsonNode object = root.path("data").path("object");
        String stripeSubscriptionId = object.path("id").asText();

        if (stripeSubscriptionId == null || stripeSubscriptionId.isEmpty()) {
            log.warn("customer.subscription.deleted: missing subscription ID");
            return;
        }

        log.info("Subscription deleted: sub={}", stripeSubscriptionId);

        Subscription sub = subscriptionMapper.selectOne(
                new LambdaQueryWrapper<Subscription>()
                        .eq(Subscription::getStripeSubscriptionId, stripeSubscriptionId));

        if (sub == null) {
            log.warn("Subscription not found for stripe subscription: {}", stripeSubscriptionId);
            return;
        }

        sub.setStatus(SubscriptionStatus.CANCELED.name());
        sub.setUpdatedAt(LocalDateTime.now());

        Long canceledAt = object.path("canceled_at").asLong();
        if (canceledAt > 0) {
            sub.setCanceledAt(LocalDateTime.ofInstant(
                    Instant.ofEpochSecond(canceledAt), ZoneId.systemDefault()));
        } else {
            sub.setCanceledAt(LocalDateTime.now());
        }

        subscriptionMapper.updateById(sub);
        log.info("Subscription canceled in DB: id={}", sub.getId());
    }
}
