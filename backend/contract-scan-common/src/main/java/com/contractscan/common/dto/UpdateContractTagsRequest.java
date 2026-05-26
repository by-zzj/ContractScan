package com.contractscan.common.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record UpdateContractTagsRequest(
        @NotEmpty List<String> tagIds
) {}
