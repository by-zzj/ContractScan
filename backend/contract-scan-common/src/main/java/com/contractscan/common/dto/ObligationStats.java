package com.contractscan.common.dto;

public record ObligationStats(
        int total,
        int pending,
        int inProgress,
        int completed,
        int overdue,
        int waived
) {}
