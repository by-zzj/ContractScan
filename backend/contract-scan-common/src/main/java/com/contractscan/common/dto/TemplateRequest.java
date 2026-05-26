package com.contractscan.common.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record TemplateRequest(
        @NotBlank String name,
        String description,
        @NotEmpty List<String> clauseIds
) {}
