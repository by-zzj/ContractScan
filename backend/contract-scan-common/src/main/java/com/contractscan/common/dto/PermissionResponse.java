package com.contractscan.common.dto;

import java.time.LocalDateTime;

public record PermissionResponse(
        String id,
        String workspaceId,
        String userId,
        String resourceType,
        String resourceId,
        String permission,
        String grantedBy,
        LocalDateTime createdAt
) {}
