package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.service.analysis.AnalysisPipeline;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.WorkspaceId;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}/analysis")
public class AnalysisController {

    private final AnalysisPipeline analysisPipeline;
    private final ContractClauseMapper clauseMapper;

    public AnalysisController(AnalysisPipeline analysisPipeline, ContractClauseMapper clauseMapper) {
        this.analysisPipeline = analysisPipeline;
        this.clauseMapper = clauseMapper;
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<String>> triggerAnalysis(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        analysisPipeline.analyze(contractId);
        return ResponseEntity.accepted()
                .body(ApiResponse.ok("分析已启动，将在后台异步执行"));
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ContractClause>>> getClauses(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        List<ContractClause> clauses = clauseMapper.selectList(
                new LambdaQueryWrapper<ContractClause>()
                        .eq(ContractClause::getContractId, contractId));
        return ResponseEntity.ok(ApiResponse.ok(clauses));
    }
}
