package com.contractscan.common.dto;

import java.time.LocalDateTime;
import java.util.List;

public record ClauseLibraryResponse(
        String id,
        String workspaceId,
        String createdBy,
        String title,
        String content,
        String category,
        List<String> tags,
        String riskLevel,
        int usageCount,
        boolean isPublic,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
