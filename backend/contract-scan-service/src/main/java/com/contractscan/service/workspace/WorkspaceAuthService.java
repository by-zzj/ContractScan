package com.contractscan.service.workspace;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class WorkspaceAuthService {

    private final WorkspaceMemberMapper workspaceMemberMapper;

    public WorkspaceAuthService(WorkspaceMemberMapper workspaceMemberMapper) {
        this.workspaceMemberMapper = workspaceMemberMapper;
    }

    public void requireWorkspaceMembership(String userId, String workspaceId, WorkspaceRole minimumRole) {
        WorkspaceMember member = findMember(userId, workspaceId);
        if (member == null) {
            throw BusinessExceptions.forbidden();
        }
        WorkspaceRole role = WorkspaceRole.valueOf(member.getRole());
        if (!role.atLeast(minimumRole)) {
            throw BusinessExceptions.forbidden();
        }
    }

    public List<String> getUserWorkspaceIds(String userId) {
        return workspaceMemberMapper.selectList(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getUserId, userId))
                .stream()
                .map(WorkspaceMember::getWorkspaceId)
                .toList();
    }

    private WorkspaceMember findMember(String userId, String workspaceId) {
        return workspaceMemberMapper.selectOne(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getUserId, userId)
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId));
    }
}
