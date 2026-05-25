package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.analysis.AnalysisPipeline;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}")
public class AnalysisController {

    private final AnalysisPipeline analysisPipeline;
    private final ContractClauseMapper clauseMapper;
    private final ContractMapper contractMapper;

    public AnalysisController(AnalysisPipeline analysisPipeline,
                              ContractClauseMapper clauseMapper,
                              ContractMapper contractMapper) {
        this.analysisPipeline = analysisPipeline;
        this.clauseMapper = clauseMapper;
        this.contractMapper = contractMapper;
    }

    @PostMapping("/analysis")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<String>> triggerAnalysis(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        analysisPipeline.analyze(contractId);
        return ResponseEntity.accepted()
                .body(ApiResponse.ok("分析已启动，将在后台异步执行"));
    }

    @GetMapping("/analysis")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ContractClause>>> getClauses(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        List<ContractClause> clauses = clauseMapper.selectList(
                new LambdaQueryWrapper<ContractClause>()
                        .eq(ContractClause::getContractId, contractId));
        return ResponseEntity.ok(ApiResponse.ok(clauses));
    }

    @PutMapping("/clauses/{clauseId}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<ContractClause>> updateClause(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @PathVariable String clauseId,
            @Valid @RequestBody UpdateClauseRequest request) {
        ContractClause clause = clauseMapper.selectById(clauseId);
        if (clause == null || !clause.getContractId().equals(contractId)) {
            throw BusinessExceptions.notFound("条款");
        }

        boolean updated = false;
        if (request.userNote() != null) {
            clause.setUserNote(request.userNote());
            updated = true;
        }
        if (request.isRiskAccepted() != null) {
            clause.setIsRiskAccepted(request.isRiskAccepted());
            updated = true;
        }
        if (request.riskLevel() != null) {
            clause.setRiskLevel(request.riskLevel());
            updated = true;
        }

        if (updated) {
            clauseMapper.updateById(clause);
        }

        return ResponseEntity.ok(ApiResponse.ok(clause));
    }

    @GetMapping("/analysis/status")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAnalysisStatus(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }

        long clauseCount = clauseMapper.selectCount(
                new LambdaQueryWrapper<ContractClause>()
                        .eq(ContractClause::getContractId, contractId));

        Map<String, Object> status = Map.of(
                "contractId", contractId,
                "status", contract.getStatus() != null ? contract.getStatus() : ContractStatus.UPLOADING.name(),
                "clauseCount", clauseCount,
                "highRiskCount", contract.getHighRiskCount() != null ? contract.getHighRiskCount() : 0,
                "mediumRiskCount", contract.getMediumRiskCount() != null ? contract.getMediumRiskCount() : 0,
                "lowRiskCount", contract.getLowRiskCount() != null ? contract.getLowRiskCount() : 0,
                "overallRiskScore", contract.getOverallRiskScore() != null ? contract.getOverallRiskScore().doubleValue() : 0,
                "createdAt", contract.getCreatedAt() != null ? contract.getCreatedAt().toString() : null,
                "updatedAt", contract.getUpdatedAt() != null ? contract.getUpdatedAt().toString() : null
        );
        return ResponseEntity.ok(ApiResponse.ok(status));
    }

    @PostMapping("/analysis/recover")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<String>> recoverAnalysis(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }

        if (!ContractStatus.FAILED.name().equals(contract.getStatus())) {
            throw BusinessExceptions.conflict("仅失败的合同分析可以重试");
        }

        analysisPipeline.analyze(contractId);
        return ResponseEntity.accepted()
                .body(ApiResponse.ok("分析已重新启动，将在后台异步执行"));
    }

    public record UpdateClauseRequest(
            String userNote,
            Boolean isRiskAccepted,
            String riskLevel
    ) {}
}
