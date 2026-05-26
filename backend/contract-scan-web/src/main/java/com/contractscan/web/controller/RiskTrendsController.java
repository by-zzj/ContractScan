package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.CategoryDistribution;
import com.contractscan.common.dto.RiskScoreTrendPoint;
import com.contractscan.common.dto.RiskTrendPoint;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.dashboard.RiskTrendsService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/dashboard")
public class RiskTrendsController {

    private final RiskTrendsService riskTrendsService;

    public RiskTrendsController(RiskTrendsService riskTrendsService) {
        this.riskTrendsService = riskTrendsService;
    }

    @GetMapping("/risk-trends")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<RiskTrendPoint>>> getRiskTrends(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(defaultValue = "6") int months) {
        List<RiskTrendPoint> trends = riskTrendsService.getRiskTrends(workspaceId, months);
        return ResponseEntity.ok(ApiResponse.ok(trends));
    }

    @GetMapping("/category-distribution")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<CategoryDistribution>>> getCategoryDistribution(
            @PathVariable @WorkspaceId String workspaceId) {
        List<CategoryDistribution> distribution = riskTrendsService.getCategoryDistribution(workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(distribution));
    }

    @GetMapping("/risk-score-trend")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<RiskScoreTrendPoint>>> getRiskScoreTrend(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(defaultValue = "6") int months) {
        List<RiskScoreTrendPoint> trend = riskTrendsService.getRiskScoreTrend(workspaceId, months);
        return ResponseEntity.ok(ApiResponse.ok(trend));
    }
}
