package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.service.workspace.WorkspaceService;
import com.contractscan.web.security.SecurityContextUtil;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/invitations")
public class InvitationController {

    private final WorkspaceService workspaceService;

    public InvitationController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @PostMapping("/{token}/accept")
    public ResponseEntity<ApiResponse<Void>> acceptInvitation(@PathVariable String token) {
        String userId = SecurityContextUtil.getCurrentUserId();
        workspaceService.acceptInvitation(token, userId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
