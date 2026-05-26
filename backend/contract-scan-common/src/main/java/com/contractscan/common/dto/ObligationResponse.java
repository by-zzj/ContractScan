package com.contractscan.common.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ObligationResponse(
        String id,
        String contractId,
        String workspaceId,
        String clauseId,
        String title,
        String description,
        String obligationType,
        LocalDate dueDate,
        LocalDateTime completedAt,
        String status,
        String priority,
        String assignedTo,
        String assigneeName,
        int reminderDays,
        LocalDateTime lastRemindedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
