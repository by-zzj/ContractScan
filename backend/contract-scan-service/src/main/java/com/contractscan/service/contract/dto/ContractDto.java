package com.contractscan.service.contract.dto;

import java.time.LocalDateTime;

public record ContractDto(
        String id,
        String workspaceId,
        String fileName,
        String fileType,
        long fileSize,
        int pageCount,
        String status,
        String overallRiskLevel,
        int highRiskCount,
        int mediumRiskCount,
        int lowRiskCount,
        String downloadUrl,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
