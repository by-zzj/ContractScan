package com.contractscan.service.dashboard;

import com.contractscan.common.dto.CategoryDistribution;
import com.contractscan.common.dto.RiskScoreTrendPoint;
import com.contractscan.common.dto.RiskTrendPoint;

import java.util.List;

/** Dashboard service for risk trend analytics. */
public interface RiskTrendsService {

    /**
     * Returns month-by-month risk distribution (high/medium/low/info counts)
     * for the last {@code months} months.
     */
    List<RiskTrendPoint> getRiskTrends(String workspaceId, int months);

    /**
     * Returns count of clauses per category for all contracts in the workspace.
     */
    List<CategoryDistribution> getCategoryDistribution(String workspaceId);

    /**
     * Returns average overall_risk_score per month for trend visualization.
     */
    List<RiskScoreTrendPoint> getRiskScoreTrend(String workspaceId, int months);
}
