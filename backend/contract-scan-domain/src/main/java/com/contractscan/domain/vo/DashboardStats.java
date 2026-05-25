package com.contractscan.domain.vo;

import com.contractscan.domain.entity.Contract;

import java.util.List;

public record DashboardStats(
        long totalContracts,
        long highRiskClauses,
        long pendingContracts,
        long memberCount,
        List<Contract> recentContracts
) {
}
