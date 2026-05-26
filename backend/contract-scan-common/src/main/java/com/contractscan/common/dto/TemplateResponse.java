package com.contractscan.common.dto;

import java.time.LocalDateTime;
import java.util.List;

public record TemplateResponse(
        String id,
        String workspaceId,
        String createdBy,
        String name,
        String description,
        List<String> clauseIds,
        boolean isDefault,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<ClauseLibraryResponse> clauses
) {}
