package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.audit.AuditService;
import com.contractscan.service.datamasking.DataMaskingService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}/mask")
public class DataMaskingController {

    private final DataMaskingService maskingService;
    private final ContractMapper contractMapper;
    private final ContractClauseMapper clauseMapper;
    private final AuditService auditService;

    public DataMaskingController(DataMaskingService maskingService,
                                  ContractMapper contractMapper,
                                  ContractClauseMapper clauseMapper,
                                  AuditService auditService) {
        this.maskingService = maskingService;
        this.contractMapper = contractMapper;
        this.clauseMapper = clauseMapper;
        this.auditService = auditService;
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Map<String, Object>>> enableMasking(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            return ResponseEntity.ok(ApiResponse.error(404, "NOT_FOUND", "合同不存在"));
        }
        contract.setIsMasked(true);
        contractMapper.updateById(contract);

        String userId = SecurityContextUtil.getCurrentUserId();
        auditService.log(workspaceId, userId, "contract.masked", "contract",
                contractId, contract.getFileName());

        List<ContractClause> clauses = clauseMapper.selectList(
                new LambdaQueryWrapper<ContractClause>()
                        .eq(ContractClause::getContractId, contractId));
        int piiCount = 0;
        Map<String, String> maskedMap = new HashMap<>();
        for (ContractClause c : clauses) {
            if (c.getClauseText() != null && maskingService.containsPII(c.getClauseText())) {
                maskedMap.put(c.getId(), maskingService.mask(c.getClauseText()));
                piiCount++;
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("masked", true);
        result.put("piiClauseCount", piiCount);
        result.put("maskedClauses", maskedMap);
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/disable")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Map<String, Object>>> disableMasking(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            return ResponseEntity.ok(ApiResponse.error(404, "NOT_FOUND", "合同不存在"));
        }
        contract.setIsMasked(false);
        contractMapper.updateById(contract);

        String userId = SecurityContextUtil.getCurrentUserId();
        auditService.log(workspaceId, userId, "contract.unmasked", "contract",
                contractId, contract.getFileName());

        Map<String, Object> result = new HashMap<>();
        result.put("masked", false);
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMaskedClauses(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            return ResponseEntity.ok(ApiResponse.error(404, "NOT_FOUND", "合同不存在"));
        }

        List<ContractClause> clauses = clauseMapper.selectList(
                new LambdaQueryWrapper<ContractClause>()
                        .eq(ContractClause::getContractId, contractId));

        Map<String, String> maskedMap = new HashMap<>();
        int piiCount = 0;
        for (ContractClause c : clauses) {
            if (c.getClauseText() != null && maskingService.containsPII(c.getClauseText())) {
                maskedMap.put(c.getId(), maskingService.mask(c.getClauseText()));
                piiCount++;
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("isMasked", Boolean.TRUE.equals(contract.getIsMasked()));
        result.put("piiClauseCount", piiCount);
        result.put("maskedClauses", maskedMap);
        return ResponseEntity.ok(ApiResponse.ok(result));
    }
}
