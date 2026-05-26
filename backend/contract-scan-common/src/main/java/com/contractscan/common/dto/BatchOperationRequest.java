package com.contractscan.common.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record BatchOperationRequest(
        @NotEmpty(message = "contractIds不能为空")
        List<String> contractIds,

        String operation
) {}
