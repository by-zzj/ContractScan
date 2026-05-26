package com.contractscan.common.dto;

/** Clause count per risk category for dashboard. */
public record CategoryDistribution(
        String category,
        long count
) {}
