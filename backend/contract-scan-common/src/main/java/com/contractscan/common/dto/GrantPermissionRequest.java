package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;

public record GrantPermissionRequest(
        @NotBlank String userId,
        @NotBlank String resourceType,
        @NotBlank String resourceId,
        @NotBlank String permission
) {}
