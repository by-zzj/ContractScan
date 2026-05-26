package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.ApprovalProcessResponse;
import com.contractscan.common.dto.ApproveStepRequest;
import com.contractscan.common.dto.CreateApprovalRequest;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.approval.ApprovalService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/approval-processes")
public class ApprovalController {

    private final ApprovalService approvalService;

    public ApprovalController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<ApprovalProcessResponse>> createProcess(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody CreateApprovalRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ApprovalProcessResponse result = approvalService.createProcess(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(result));
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ApprovalProcessResponse>>> listProcesses(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(required = false) String contractId) {
        List<ApprovalProcessResponse> processes = approvalService.listProcesses(workspaceId, contractId);
        return ResponseEntity.ok(ApiResponse.ok(processes));
    }

    @GetMapping("/{processId}")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<ApprovalProcessResponse>> getProcess(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String processId) {
        ApprovalProcessResponse result = approvalService.getProcess(processId);
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping("/{processId}/steps/{stepId}/decide")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> approveStep(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String processId,
            @PathVariable String stepId,
            @Valid @RequestBody ApproveStepRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        approvalService.approveStep(userId, stepId, request);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @PostMapping("/{processId}/cancel")
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<Void>> cancelProcess(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String processId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        approvalService.cancelProcess(userId, processId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
