package com.contractscan.domain.vo;

public record UsageStats(
        long contractsThisMonth,
        long analysesThisMonth,
        long totalContracts,
        long totalAnalyses,
        long storageBytes
) {
}
