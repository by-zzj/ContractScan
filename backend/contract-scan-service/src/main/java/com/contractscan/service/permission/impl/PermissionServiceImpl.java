package com.contractscan.service.permission.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.PermissionResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.entity.WorkspacePermission;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.domain.mapper.WorkspacePermissionMapper;
import com.contractscan.service.permission.PermissionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PermissionServiceImpl implements PermissionService {

    private final WorkspacePermissionMapper permissionMapper;
    private final WorkspaceMemberMapper memberMapper;

    public PermissionServiceImpl(WorkspacePermissionMapper permissionMapper,
                                  WorkspaceMemberMapper memberMapper) {
        this.permissionMapper = permissionMapper;
        this.memberMapper = memberMapper;
    }

    @Override
    @Transactional
    public PermissionResponse grantPermission(String workspaceId, String granterId, String userId,
                                               String resourceType, String resourceId, String permission) {
        // Check for duplicate
        WorkspacePermission existing = permissionMapper.selectOne(
                new LambdaQueryWrapper<WorkspacePermission>()
                        .eq(WorkspacePermission::getWorkspaceId, workspaceId)
                        .eq(WorkspacePermission::getUserId, userId)
                        .eq(WorkspacePermission::getResourceType, resourceType)
                        .eq(WorkspacePermission::getResourceId, resourceId)
                        .eq(WorkspacePermission::getPermission, permission));
        if (existing != null) {
            throw BusinessExceptions.conflict("该权限已存在");
        }

        WorkspacePermission entity = new WorkspacePermission();
        entity.setWorkspaceId(workspaceId);
        entity.setUserId(userId);
        entity.setResourceType(resourceType);
        entity.setResourceId(resourceId);
        entity.setPermission(permission);
        entity.setGrantedBy(granterId);
        permissionMapper.insert(entity);

        return toResponse(entity);
    }

    @Override
    @Transactional
    public void revokePermission(String workspaceId, String permissionId) {
        WorkspacePermission entity = permissionMapper.selectById(permissionId);
        if (entity == null || !entity.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("权限");
        }
        permissionMapper.deleteById(permissionId);
    }

    @Override
    public boolean checkPermission(String workspaceId, String userId,
                                    String resourceType, String resourceId, String permission) {
        if (isAdminOrOwner(workspaceId, userId)) {
            return true;
        }
        WorkspacePermission entity = permissionMapper.selectOne(
                new LambdaQueryWrapper<WorkspacePermission>()
                        .eq(WorkspacePermission::getWorkspaceId, workspaceId)
                        .eq(WorkspacePermission::getUserId, userId)
                        .eq(WorkspacePermission::getResourceType, resourceType)
                        .eq(WorkspacePermission::getResourceId, resourceId)
                        .eq(WorkspacePermission::getPermission, permission));
        return entity != null;
    }

    @Override
    public void requirePermission(String workspaceId, String userId,
                                   String resourceType, String resourceId, String permission) {
        if (!checkPermission(workspaceId, userId, resourceType, resourceId, permission)) {
            throw BusinessExceptions.forbidden();
        }
    }

    @Override
    public List<PermissionResponse> getResourcePermissions(String workspaceId,
                                                            String resourceType, String resourceId) {
        List<WorkspacePermission> entities = permissionMapper.selectList(
                new LambdaQueryWrapper<WorkspacePermission>()
                        .eq(WorkspacePermission::getWorkspaceId, workspaceId)
                        .eq(WorkspacePermission::getResourceType, resourceType)
                        .eq(WorkspacePermission::getResourceId, resourceId));
        return entities.stream().map(this::toResponse).toList();
    }

    @Override
    public List<PermissionResponse> getUserPermissions(String workspaceId, String userId) {
        List<WorkspacePermission> entities = permissionMapper.selectList(
                new LambdaQueryWrapper<WorkspacePermission>()
                        .eq(WorkspacePermission::getWorkspaceId, workspaceId)
                        .eq(WorkspacePermission::getUserId, userId));
        return entities.stream().map(this::toResponse).toList();
    }

    private PermissionResponse toResponse(WorkspacePermission entity) {
        return new PermissionResponse(
                entity.getId(),
                entity.getWorkspaceId(),
                entity.getUserId(),
                entity.getResourceType(),
                entity.getResourceId(),
                entity.getPermission(),
                entity.getGrantedBy(),
                entity.getCreatedAt()
        );
    }

    private boolean isAdminOrOwner(String workspaceId, String userId) {
        WorkspaceMember member = memberMapper.selectOne(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId)
                        .eq(WorkspaceMember::getUserId, userId));
        if (member == null) {
            return false;
        }
        WorkspaceRole role = WorkspaceRole.valueOf(member.getRole());
        return role.atLeast(WorkspaceRole.ADMIN);
    }
}
