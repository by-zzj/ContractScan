package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.BatchOperationRequest;
import com.contractscan.common.dto.BatchOperationResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.contract.BatchOperationService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/batch")
public class BatchController {

    private final BatchOperationService batchOperationService;

    public BatchController(BatchOperationService batchOperationService) {
        this.batchOperationService = batchOperationService;
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<BatchOperationResponse>> batchOperate(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody BatchOperationRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();

        BatchOperationResponse result = switch (request.operation()) {
            case "delete" -> batchOperationService.batchDelete(workspaceId, userId, request.contractIds());
            case "reanalyze" -> batchOperationService.batchReanalyze(workspaceId, userId, request.contractIds());
            default -> throw new IllegalArgumentException("不支持的操作: " + request.operation()
                    + "，仅支持 delete 或 reanalyze");
        };

        return ResponseEntity.ok(ApiResponse.ok(result));
    }
}
