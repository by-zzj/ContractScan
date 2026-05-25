package com.contractscan.domain.vo;

import java.time.LocalDateTime;

public record SubscriptionInfo(
        String tier,
        String status,
        LocalDateTime currentPeriodStart,
        LocalDateTime currentPeriodEnd,
        LocalDateTime canceledAt
) {
}
