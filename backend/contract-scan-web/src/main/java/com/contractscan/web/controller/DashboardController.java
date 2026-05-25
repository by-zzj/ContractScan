package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.enums.RiskLevel;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.domain.vo.DashboardStats;
import com.contractscan.domain.vo.RiskDistribution;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/dashboard")
public class DashboardController {

    private final ContractMapper contractMapper;
    private final ContractClauseMapper clauseMapper;
    private final WorkspaceMemberMapper memberMapper;

    public DashboardController(ContractMapper contractMapper,
                               ContractClauseMapper clauseMapper,
                               WorkspaceMemberMapper memberMapper) {
        this.contractMapper = contractMapper;
        this.clauseMapper = clauseMapper;
        this.memberMapper = memberMapper;
    }

    @GetMapping("/stats")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<DashboardStats>> getStats(
            @PathVariable @WorkspaceId String workspaceId) {

        List<String> contractIds = getContractIds(workspaceId);

        long totalContracts = contractIds.size();

        long highRiskClauses = contractIds.isEmpty() ? 0 :
                clauseMapper.selectCount(
                        new LambdaQueryWrapper<ContractClause>()
                                .eq(ContractClause::getRiskLevel, RiskLevel.HIGH.name())
                                .in(ContractClause::getContractId, contractIds));

        long pendingContracts = contractMapper.selectCount(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId)
                        .eq(Contract::getStatus, ContractStatus.PENDING.name()));

        long memberCount = memberMapper.selectCount(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId));

        List<Contract> recentContracts = contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId)
                        .orderByDesc(Contract::getCreatedAt)
                        .last("LIMIT 5"));

        return ResponseEntity.ok(ApiResponse.ok(new DashboardStats(
                totalContracts, highRiskClauses, pendingContracts, memberCount, recentContracts)));
    }

    @GetMapping("/risk-distribution")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<RiskDistribution>> getRiskDistribution(
            @PathVariable @WorkspaceId String workspaceId) {

        List<String> contractIds = getContractIds(workspaceId);

        int[] counts = contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId))
                .stream()
                .map(c -> new int[]{
                        c.getHighRiskCount() != null ? c.getHighRiskCount() : 0,
                        c.getMediumRiskCount() != null ? c.getMediumRiskCount() : 0,
                        c.getLowRiskCount() != null ? c.getLowRiskCount() : 0
                })
                .reduce(new int[]{0, 0, 0}, (a, b) -> new int[]{
                        a[0] + b[0], a[1] + b[1], a[2] + b[2]
                });

        long totalClauses = contractIds.isEmpty() ? 0L :
                clauseMapper.selectCount(
                        new LambdaQueryWrapper<ContractClause>()
                                .in(ContractClause::getContractId, contractIds));
        int info = (int) (totalClauses - counts[0] - counts[1] - counts[2]);

        return ResponseEntity.ok(ApiResponse.ok(
                new RiskDistribution(counts[0], counts[1], counts[2], Math.max(0, info))));
    }

    private List<String> getContractIds(String workspaceId) {
        return contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .select(Contract::getId)
                        .eq(Contract::getWorkspaceId, workspaceId))
                .stream()
                .map(Contract::getId)
                .toList();
    }
}
