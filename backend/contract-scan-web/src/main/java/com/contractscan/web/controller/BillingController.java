package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.service.billing.BillingService;
import com.contractscan.web.dto.request.CreateCheckoutSessionRequest;
import com.contractscan.web.security.SecurityContextUtil;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final BillingService billingService;

    public BillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    @PostMapping("/create-checkout-session")
    public ResponseEntity<ApiResponse<CheckoutUrlResponse>> createCheckoutSession(
            @Valid @RequestBody CreateCheckoutSessionRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        String checkoutUrl = billingService.createCheckoutSession(userId, request.priceId());
        return ResponseEntity.ok(ApiResponse.ok(new CheckoutUrlResponse(checkoutUrl)));
    }

    @PostMapping("/customer-portal")
    public ResponseEntity<ApiResponse<CheckoutUrlResponse>> createCustomerPortal() {
        String userId = SecurityContextUtil.getCurrentUserId();
        String portalUrl = billingService.createCustomerPortal(userId);
        return ResponseEntity.ok(ApiResponse.ok(new CheckoutUrlResponse(portalUrl)));
    }

    /** Response DTO for checkout/customer-portal URLs. */
    public record CheckoutUrlResponse(String url) {}
}
