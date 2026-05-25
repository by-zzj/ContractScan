package com.contractscan.web.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CreateCheckoutSessionRequest(
        @NotBlank String priceId,
        String plan
) {}
