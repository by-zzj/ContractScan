package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;

public record ApprovalStepDto(
        int order,
        @NotBlank String approverId
) {}
