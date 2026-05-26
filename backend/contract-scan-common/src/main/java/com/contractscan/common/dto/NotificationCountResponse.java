package com.contractscan.common.dto;

public record NotificationCountResponse(
        long unreadCount,
        long totalCount
) {}
