package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;

public record ApproveStepRequest(
        @NotBlank String decision,
        String comment
) {}
