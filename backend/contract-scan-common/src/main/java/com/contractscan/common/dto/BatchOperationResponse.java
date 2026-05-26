package com.contractscan.common.dto;

import java.util.List;

public record BatchOperationResponse(
        int successCount,
        int failCount,
        List<String> failedIds
) {}
