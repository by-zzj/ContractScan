package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record AnnotationRequest(
        @NotBlank String contractId,
        @NotBlank String annotationType,
        @NotBlank String color,
        @NotNull Map<String, Object> position,
        String content,
        Map<String, Object> riskInfo
) {}
