package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.ContractVersionDto;
import com.contractscan.common.dto.VersionDiffResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.contract.ContractVersionService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}/versions")
public class ContractVersionController {

    private final ContractVersionService contractVersionService;

    public ContractVersionController(ContractVersionService contractVersionService) {
        this.contractVersionService = contractVersionService;
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ContractVersionDto>>> getVersionHistory(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        List<ContractVersionDto> versions = contractVersionService.getVersionHistory(userId, contractId);
        return ResponseEntity.ok(ApiResponse.ok(versions));
    }

    @GetMapping("/compare")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<VersionDiffResponse>> compareVersions(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @RequestParam int v1,
            @RequestParam int v2) {
        String userId = SecurityContextUtil.getCurrentUserId();
        VersionDiffResponse diff = contractVersionService.compareVersions(userId, contractId, v1, v2);
        return ResponseEntity.ok(ApiResponse.ok(diff));
    }
}
