package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Subscription;
import com.contractscan.domain.mapper.SubscriptionMapper;
import com.contractscan.domain.vo.SubscriptionInfo;
import com.contractscan.service.workspace.WorkspaceService;
import com.contractscan.service.workspace.dto.CreateWorkspaceRequest;
import com.contractscan.service.workspace.dto.InviteMemberRequest;
import com.contractscan.service.workspace.dto.MemberDto;
import com.contractscan.service.workspace.dto.WorkspaceDto;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {

    private final WorkspaceService workspaceService;
    private final SubscriptionMapper subscriptionMapper;

    public WorkspaceController(WorkspaceService workspaceService,
                               SubscriptionMapper subscriptionMapper) {
        this.workspaceService = workspaceService;
        this.subscriptionMapper = subscriptionMapper;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkspaceDto>>> listUserWorkspaces() {
        String userId = SecurityContextUtil.getCurrentUserId();
        List<WorkspaceDto> workspaces = workspaceService.listUserWorkspaces(userId);
        return ResponseEntity.ok(ApiResponse.ok(workspaces));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<WorkspaceDto>> createWorkspace(
            @Valid @RequestBody CreateWorkspaceRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        WorkspaceDto workspace = workspaceService.createWorkspace(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(workspace));
    }

    @GetMapping("/{workspaceId}")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<WorkspaceDto>> getWorkspace(
            @PathVariable @WorkspaceId String workspaceId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        WorkspaceDto workspace = workspaceService.getWorkspace(userId, workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(workspace));
    }

    @DeleteMapping("/{workspaceId}")
    @RequireWorkspaceRole(WorkspaceRole.OWNER)
    public ResponseEntity<ApiResponse<Void>> deleteWorkspace(
            @PathVariable @WorkspaceId String workspaceId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        workspaceService.deleteWorkspace(userId, workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping("/{workspaceId}/members")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<MemberDto>>> listMembers(
            @PathVariable @WorkspaceId String workspaceId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        List<MemberDto> members = workspaceService.listMembers(userId, workspaceId);
        return ResponseEntity.ok(ApiResponse.ok(members));
    }

    @PutMapping("/{workspaceId}/members/{targetUserId}")
    @RequireWorkspaceRole(WorkspaceRole.OWNER)
    public ResponseEntity<ApiResponse<Void>> updateMemberRole(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String targetUserId,
            @Valid @RequestBody UpdateMemberRoleRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        workspaceService.updateMemberRole(userId, workspaceId, targetUserId, request.role());
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @DeleteMapping("/{workspaceId}/members/{targetUserId}")
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<Void>> removeMember(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String targetUserId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        workspaceService.removeMember(userId, workspaceId, targetUserId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @PostMapping("/{workspaceId}/invitations")
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<Void>> inviteMember(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody InviteMemberRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        workspaceService.inviteMember(userId, workspaceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(null));
    }

    @GetMapping("/{workspaceId}/subscription")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<SubscriptionInfo>> getSubscription(
            @PathVariable @WorkspaceId String workspaceId) {
        Subscription subscription = subscriptionMapper.selectOne(
                new LambdaQueryWrapper<Subscription>()
                        .eq(Subscription::getWorkspaceId, workspaceId));
        if (subscription == null) {
            throw BusinessExceptions.notFound("订阅");
        }
        SubscriptionInfo info = new SubscriptionInfo(
                subscription.getTier(),
                subscription.getStatus(),
                subscription.getCurrentPeriodStart(),
                subscription.getCurrentPeriodEnd(),
                subscription.getCanceledAt());
        return ResponseEntity.ok(ApiResponse.ok(info));
    }

    public record UpdateMemberRoleRequest(@jakarta.validation.constraints.NotBlank String role) {}
}
