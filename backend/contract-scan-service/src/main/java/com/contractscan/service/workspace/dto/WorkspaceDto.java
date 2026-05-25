package com.contractscan.service.workspace.dto;

import java.time.LocalDateTime;

public record WorkspaceDto(
        String id,
        String name,
        String slug,
        String role,
        long memberCount,
        long contractCount,
        LocalDateTime createdAt
) {}
