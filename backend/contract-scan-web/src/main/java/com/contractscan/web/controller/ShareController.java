package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.domain.entity.ShareLink;
import com.contractscan.service.sharing.ShareService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ShareController {

    private final ShareService shareService;

    public ShareController(ShareService shareService) {
        this.shareService = shareService;
    }

    @PostMapping("/workspaces/{workspaceId}/contracts/{contractId}/share")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Map<String, Object>>> createShare(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @RequestParam(required = false) String password,
            @RequestParam(required = false, defaultValue = "7") int expireDays) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ShareLink link = shareService.createShareLink(workspaceId, userId, contractId,
                password, expireDays);

        Map<String, Object> result = new HashMap<>();
        result.put("id", link.getId());
        result.put("token", link.getToken());
        result.put("url", "/share/" + link.getToken());
        result.put("expiresAt", link.getExpiresAt());
        result.put("hasPassword", link.getPassword() != null);
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/workspaces/{workspaceId}/contracts/{contractId}/share")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ShareLink>>> getShares(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        List<ShareLink> links = shareService.getContractShares(contractId);
        return ResponseEntity.ok(ApiResponse.ok(links));
    }

    @DeleteMapping("/workspaces/{workspaceId}/share/links/{linkId}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> revokeShare(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String linkId) {
        shareService.revokeShare(linkId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @PostMapping("/share/{token}/access")
    public ResponseEntity<ApiResponse<Map<String, Object>>> accessShared(
            @PathVariable String token,
            @RequestParam(required = false) String password) {
        ShareLink link = shareService.verifyAndAccess(token, password);
        Map<String, Object> result = new HashMap<>();
        result.put("contractId", link.getContractId());
        result.put("viewCount", link.getViewCount());
        return ResponseEntity.ok(ApiResponse.ok(result));
    }
}
