package com.contractscan.common.dto;

/** Month-by-month risk distribution for dashboard trends. */
public record RiskTrendPoint(
        String month,
        int highCount,
        int mediumCount,
        int lowCount,
        int infoCount
) {}
