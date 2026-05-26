package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record ObligationRequest(
        @NotBlank String contractId,
        @NotBlank String workspaceId,
        String clauseId,
        @NotBlank String title,
        String description,
        String obligationType,
        LocalDate dueDate,
        String priority,
        String assigneeId,
        int reminderDays
) {}
