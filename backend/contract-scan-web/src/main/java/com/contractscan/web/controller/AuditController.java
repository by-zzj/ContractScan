package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.domain.entity.AuditLog;
import com.contractscan.domain.mapper.AuditLogMapper;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/audit-logs")
public class AuditController {

    private final AuditLogMapper auditLogMapper;

    public AuditController(AuditLogMapper auditLogMapper) {
        this.auditLogMapper = auditLogMapper;
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<List<AuditLog>>> getAuditLogs(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "50") int pageSize,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String resourceType,
            @RequestParam(required = false) String actorId) {
        LambdaQueryWrapper<AuditLog> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(AuditLog::getWorkspaceId, workspaceId);
        if (action != null && !action.isBlank()) {
            wrapper.eq(AuditLog::getAction, action);
        }
        if (resourceType != null && !resourceType.isBlank()) {
            wrapper.eq(AuditLog::getResourceType, resourceType);
        }
        if (actorId != null && !actorId.isBlank()) {
            wrapper.eq(AuditLog::getActorId, actorId);
        }
        wrapper.orderByDesc(AuditLog::getCreatedAt);

        Page<AuditLog> p = new Page<>(page, pageSize);
        Page<AuditLog> result = auditLogMapper.selectPage(p, wrapper);
        return ResponseEntity.ok(ApiResponse.collection(result.getRecords(),
                result.getTotal(), page, pageSize));
    }

    @GetMapping("/actions")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<String>>> getActionTypes(
            @PathVariable @WorkspaceId String workspaceId) {
        LambdaQueryWrapper<AuditLog> wrapper = new LambdaQueryWrapper<>();
        wrapper.select(AuditLog::getAction)
                .eq(AuditLog::getWorkspaceId, workspaceId)
                .groupBy(AuditLog::getAction);
        List<AuditLog> logs = auditLogMapper.selectList(wrapper);
        List<String> actions = logs.stream().map(AuditLog::getAction).distinct().toList();
        return ResponseEntity.ok(ApiResponse.ok(actions));
    }
}
