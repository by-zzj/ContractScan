package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.ObligationRequest;
import com.contractscan.common.dto.ObligationResponse;
import com.contractscan.common.dto.ObligationStats;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.obligation.ObligationService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}")
public class ObligationController {

    private final ObligationService obligationService;

    public ObligationController(ObligationService obligationService) {
        this.obligationService = obligationService;
    }

    @GetMapping("/obligations")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ObligationResponse>>> listObligations(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(required = false) String contractId) {
        if (contractId != null && !contractId.isBlank()) {
            List<ObligationResponse> obligations = obligationService.getContractObligations(contractId);
            return ResponseEntity.ok(ApiResponse.ok(obligations));
        }
        // If no contractId, return empty list
        return ResponseEntity.ok(ApiResponse.ok(List.of()));
    }

    @PostMapping("/obligations")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<ObligationResponse>> createObligation(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody ObligationRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ObligationResponse response = obligationService.createObligation(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(response));
    }

    @GetMapping("/obligations/{id}")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<ObligationResponse>> getObligation(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String id) {
        ObligationResponse response = obligationService.getObligation(id);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PutMapping("/obligations/{id}/status")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<ObligationResponse>> updateStatus(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String id,
            @Valid @RequestBody UpdateStatusRequest request) {
        ObligationResponse response = obligationService.updateStatus(id, request.status());
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @DeleteMapping("/obligations/{id}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> deleteObligation(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String id) {
        String userId = SecurityContextUtil.getCurrentUserId();
        obligationService.deleteObligation(id, userId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping("/obligations/stats")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<ObligationStats>> getStats(
            @PathVariable @WorkspaceId String workspaceId) {
        ObligationStats stats = obligationService.getStats(workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(stats));
    }

    @GetMapping("/obligations/upcoming")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ObligationResponse>>> getUpcomingDue(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(defaultValue = "7") int days) {
        List<ObligationResponse> obligations = obligationService.getUpcomingDue(days);
        return ResponseEntity.ok(ApiResponse.ok(obligations));
    }

    public record UpdateStatusRequest(@jakarta.validation.constraints.NotBlank String status) {}
}
