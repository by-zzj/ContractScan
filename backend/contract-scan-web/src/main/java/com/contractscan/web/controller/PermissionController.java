package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.GrantPermissionRequest;
import com.contractscan.common.dto.PermissionResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.permission.PermissionService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/permissions")
public class PermissionController {

    private final PermissionService permissionService;

    public PermissionController(PermissionService permissionService) {
        this.permissionService = permissionService;
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<PermissionResponse>> grantPermission(
            @WorkspaceId @PathVariable String workspaceId,
            @Valid @RequestBody GrantPermissionRequest request) {
        String granterId = SecurityContextUtil.getCurrentUserId();
        PermissionResponse result = permissionService.grantPermission(
                workspaceId,
                granterId,
                request.userId(),
                request.resourceType(),
                request.resourceId(),
                request.permission());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(result));
    }

    @DeleteMapping("/{permissionId}")
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<Void>> revokePermission(
            @WorkspaceId @PathVariable String workspaceId,
            @PathVariable String permissionId) {
        permissionService.revokePermission(workspaceId, permissionId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<PermissionResponse>>> getResourcePermissions(
            @WorkspaceId @PathVariable String workspaceId,
            @RequestParam String resourceType,
            @RequestParam String resourceId) {
        List<PermissionResponse> permissions = permissionService.getResourcePermissions(
                workspaceId, resourceType, resourceId);
        return ResponseEntity.ok(ApiResponse.ok(permissions));
    }

    @GetMapping("/users/{userId}")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<PermissionResponse>>> getUserPermissions(
            @WorkspaceId @PathVariable String workspaceId,
            @PathVariable String userId) {
        List<PermissionResponse> permissions = permissionService.getUserPermissions(
                workspaceId, userId);
        return ResponseEntity.ok(ApiResponse.ok(permissions));
    }
}
