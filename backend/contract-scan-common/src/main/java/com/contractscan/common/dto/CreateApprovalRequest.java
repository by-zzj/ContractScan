package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record CreateApprovalRequest(
        @NotBlank String contractId,
        @NotBlank String title,
        @NotEmpty List<ApprovalStepDto> steps
) {}
