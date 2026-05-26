package com.contractscan.common.dto;

import java.time.LocalDateTime;

public record ContractVersionDto(
        String contractId,
        int version,
        String fileName,
        String versionNote,
        String changeSummary,
        LocalDateTime createdAt
) {}
