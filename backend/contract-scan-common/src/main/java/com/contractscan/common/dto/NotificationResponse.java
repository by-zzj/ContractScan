package com.contractscan.common.dto;

import java.time.LocalDateTime;

public record NotificationResponse(
        String id,
        String userId,
        String workspaceId,
        String type,
        String title,
        String message,
        String relatedContractId,
        boolean isRead,
        LocalDateTime createdAt
) {}
