package com.contractscan.common.dto;

import java.time.LocalDateTime;
import java.util.List;

public record ApprovalProcessResponse(
        String id,
        String contractId,
        String workspaceId,
        String createdBy,
        String creatorName,
        String title,
        String status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<ApprovalStepResponse> steps
) {}
