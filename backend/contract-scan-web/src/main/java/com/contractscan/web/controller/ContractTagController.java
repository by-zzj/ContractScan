package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.ContractTagResponse;
import com.contractscan.common.dto.UpdateContractTagsRequest;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.contract.ContractTagService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/workspaces/{workspaceId}")
public class ContractTagController {

    private final ContractTagService contractTagService;

    public ContractTagController(ContractTagService contractTagService) {
        this.contractTagService = contractTagService;
    }

    @GetMapping("/tags")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ContractTagResponse>>> listTags(
            @PathVariable @WorkspaceId String workspaceId) {
        List<ContractTagResponse> tags = contractTagService.listTags(workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(tags));
    }

    @PostMapping("/tags")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<ContractTagResponse>> createTag(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestBody Map<String, String> body) {
        String userId = SecurityContextUtil.getCurrentUserId();
        String name = body.get("name");
        String color = body.get("color");
        ContractTagResponse tag = contractTagService.createTag(userId, workspaceId, name, color);
        return ResponseEntity.ok(ApiResponse.ok(tag));
    }

    @DeleteMapping("/tags/{tagId}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> deleteTag(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String tagId) {
        contractTagService.deleteTag(workspaceId, tagId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @PutMapping("/contracts/{contractId}/tags")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> updateContractTags(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @Valid @RequestBody UpdateContractTagsRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        contractTagService.updateContractTags(userId, workspaceId, contractId, request.tagIds());
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
