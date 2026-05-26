package com.contractscan.common.dto;

/** Average risk score per month for dashboard trend line. */
public record RiskScoreTrendPoint(
        String month,
        double avgRiskScore
) {}
