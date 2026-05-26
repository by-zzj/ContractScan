package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.ClauseLibraryRequest;
import com.contractscan.common.dto.ClauseLibraryResponse;
import com.contractscan.common.dto.ClauseMatchResponse;
import com.contractscan.common.dto.TemplateRequest;
import com.contractscan.common.dto.TemplateResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.clause.ClauseLibraryService;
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
import java.util.Map;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}")
public class ClauseLibraryController {

    private final ClauseLibraryService clauseLibraryService;

    public ClauseLibraryController(ClauseLibraryService clauseLibraryService) {
        this.clauseLibraryService = clauseLibraryService;
    }

    @GetMapping("/clause-library")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ClauseLibraryResponse>>> searchLibrary(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category) {
        List<ClauseLibraryResponse> results = clauseLibraryService.searchLibrary(workspaceId, q, category);
        return ResponseEntity.ok(ApiResponse.ok(results));
    }

    @PostMapping("/clause-library")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<ClauseLibraryResponse>> saveClause(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody ClauseLibraryRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ClauseLibraryResponse result = clauseLibraryService.saveClause(userId, workspaceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(result));
    }

    @DeleteMapping("/clause-library/{id}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> deleteClause(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String id) {
        clauseLibraryService.deleteClause(id);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @PostMapping("/clause-library/match")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ClauseMatchResponse>>> matchClauses(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestBody Map<String, String> body) {
        String text = body.get("text");
        List<ClauseMatchResponse> results = clauseLibraryService.findMatchingClauses(workspaceId, text);
        return ResponseEntity.ok(ApiResponse.ok(results));
    }

    @GetMapping("/templates")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<TemplateResponse>>> listTemplates(
            @PathVariable @WorkspaceId String workspaceId) {
        List<TemplateResponse> templates = clauseLibraryService.listTemplates(workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(templates));
    }

    @PostMapping("/templates")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<TemplateResponse>> createTemplate(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody TemplateRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        TemplateResponse result = clauseLibraryService.createTemplate(userId, workspaceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(result));
    }

    @GetMapping("/templates/{templateId}/generate")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<String>> generateDraft(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String templateId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        String draft = clauseLibraryService.generateDraftFromTemplate(userId, templateId);
        return ResponseEntity.ok(ApiResponse.ok(draft));
    }
}
