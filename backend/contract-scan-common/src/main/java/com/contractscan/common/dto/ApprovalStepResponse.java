package com.contractscan.common.dto;

import java.time.LocalDateTime;

public record ApprovalStepResponse(
        String id,
        String processId,
        int stepOrder,
        String approverId,
        String approverName,
        String status,
        String comment,
        LocalDateTime decidedAt,
        LocalDateTime createdAt
) {}
