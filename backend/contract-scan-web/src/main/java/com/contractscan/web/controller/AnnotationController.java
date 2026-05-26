package com.contractscan.web.controller;

import com.contractscan.common.dto.AnnotationRequest;
import com.contractscan.common.dto.AnnotationResponse;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.annotation.AnnotationService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}")
public class AnnotationController {

    private final AnnotationService annotationService;

    public AnnotationController(AnnotationService annotationService) {
        this.annotationService = annotationService;
    }

    @GetMapping("/annotations")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<AnnotationResponse>>> getAnnotations(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        List<AnnotationResponse> annotations = annotationService.getAnnotations(contractId);
        return ResponseEntity.ok(ApiResponse.ok(annotations));
    }

    @PostMapping("/annotations")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<AnnotationResponse>> createAnnotation(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @Valid @RequestBody AnnotationRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        AnnotationResponse result = annotationService.createAnnotation(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(result));
    }

    @DeleteMapping("/annotations/{annotationId}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> deleteAnnotation(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @PathVariable String annotationId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        annotationService.deleteAnnotation(annotationId, userId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
