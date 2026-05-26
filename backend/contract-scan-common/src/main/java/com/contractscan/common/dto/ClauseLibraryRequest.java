package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record ClauseLibraryRequest(
        @NotBlank String title,
        @NotBlank String content,
        @NotBlank String category,
        List<String> tags,
        String riskLevel,
        boolean isPublic
) {}
