package com.contractscan.service.workspace.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.enums.InvitationStatus;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.entity.Workspace;
import com.contractscan.domain.entity.WorkspaceInvitation;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.ProfileMapper;
import com.contractscan.domain.mapper.WorkspaceInvitationMapper;
import com.contractscan.domain.mapper.WorkspaceMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.service.audit.AuditService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import com.contractscan.service.workspace.WorkspaceService;
import com.contractscan.service.workspace.dto.CreateWorkspaceRequest;
import com.contractscan.service.workspace.dto.InviteMemberRequest;
import com.contractscan.service.workspace.dto.MemberDto;
import com.contractscan.service.workspace.dto.WorkspaceDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class WorkspaceServiceImpl implements WorkspaceService {

    private final WorkspaceMapper workspaceMapper;
    private final WorkspaceMemberMapper workspaceMemberMapper;
    private final WorkspaceInvitationMapper invitationMapper;
    private final ProfileMapper profileMapper;
    private final ContractMapper contractMapper;
    private final WorkspaceAuthService workspaceAuthService;
    private final AuditService auditService;

    public WorkspaceServiceImpl(WorkspaceMapper workspaceMapper,
                                WorkspaceMemberMapper workspaceMemberMapper,
                                WorkspaceInvitationMapper invitationMapper,
                                ProfileMapper profileMapper,
                                ContractMapper contractMapper,
                                WorkspaceAuthService workspaceAuthService,
                                AuditService auditService) {
        this.workspaceMapper = workspaceMapper;
        this.workspaceMemberMapper = workspaceMemberMapper;
        this.invitationMapper = invitationMapper;
        this.profileMapper = profileMapper;
        this.contractMapper = contractMapper;
        this.workspaceAuthService = workspaceAuthService;
        this.auditService = auditService;
    }

    @Override
    @Transactional
    public WorkspaceDto createWorkspace(String userId, CreateWorkspaceRequest request) {
        Workspace workspace = new Workspace();
        workspace.setName(request.name());
        workspace.setSlug(generateSlug(request.name()));
        workspaceMapper.insert(workspace);

        WorkspaceMember member = new WorkspaceMember();
        member.setWorkspaceId(workspace.getId());
        member.setUserId(userId);
        member.setRole(WorkspaceRole.OWNER.name());
        member.setJoinedAt(LocalDateTime.now());
        workspaceMemberMapper.insert(member);

        auditService.log(workspace.getId(), userId, "workspace.created", "workspace", workspace.getName());

        return toDto(workspace, WorkspaceRole.OWNER.name(), 1, 0);
    }

    @Override
    public List<WorkspaceDto> listUserWorkspaces(String userId) {
        List<String> workspaceIds = workspaceMemberMapper.selectList(
                        new LambdaQueryWrapper<WorkspaceMember>()
                                .eq(WorkspaceMember::getUserId, userId))
                .stream()
                .map(WorkspaceMember::getWorkspaceId)
                .toList();

        if (workspaceIds.isEmpty()) {
            return List.of();
        }

        List<Workspace> workspaces = workspaceMapper.selectBatchIds(workspaceIds);

        return workspaces.stream().map(ws -> {
            WorkspaceMember member = workspaceMemberMapper.selectOne(
                    new LambdaQueryWrapper<WorkspaceMember>()
                            .eq(WorkspaceMember::getWorkspaceId, ws.getId())
                            .eq(WorkspaceMember::getUserId, userId));
            long memberCount = workspaceMemberMapper.selectCount(
                    new LambdaQueryWrapper<WorkspaceMember>()
                            .eq(WorkspaceMember::getWorkspaceId, ws.getId()));
            long contractCount = contractMapper.selectCount(
                    new LambdaQueryWrapper<Contract>()
                            .eq(Contract::getWorkspaceId, ws.getId()));
            return toDto(ws, member != null ? member.getRole() : "",
                    memberCount, contractCount);
        }).toList();
    }

    @Override
    public WorkspaceDto getWorkspace(String userId, String workspaceId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);

        Workspace workspace = workspaceMapper.selectById(workspaceId);
        if (workspace == null) {
            throw BusinessExceptions.notFound("工作空间");
        }

        WorkspaceMember member = workspaceMemberMapper.selectOne(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId)
                        .eq(WorkspaceMember::getUserId, userId));
        long memberCount = workspaceMemberMapper.selectCount(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId));
        long contractCount = contractMapper.selectCount(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId));

        return toDto(workspace, member != null ? member.getRole() : "", memberCount, contractCount);
    }

    @Override
    @Transactional
    public void deleteWorkspace(String userId, String workspaceId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.OWNER);
        workspaceMapper.deleteById(workspaceId);
    }

    @Override
    public List<MemberDto> listMembers(String userId, String workspaceId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);

        List<WorkspaceMember> members = workspaceMemberMapper.selectList(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId));

        return members.stream().map(m -> {
            Profile profile = profileMapper.selectById(m.getUserId());
            return new MemberDto(
                    m.getUserId(),
                    profile != null ? profile.getEmail() : "",
                    profile != null ? profile.getFullName() : "",
                    profile != null ? profile.getAvatarUrl() : null,
                    m.getRole(),
                    m.getJoinedAt() != null ? m.getJoinedAt().toString() : null
            );
        }).toList();
    }

    @Override
    @Transactional
    public void updateMemberRole(String userId, String workspaceId, String targetUserId, String role) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.OWNER);

        WorkspaceMember member = workspaceMemberMapper.selectOne(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId)
                        .eq(WorkspaceMember::getUserId, targetUserId));
        if (member == null) {
            throw BusinessExceptions.notFound("成员");
        }
        member.setRole(role);
        workspaceMemberMapper.updateById(member);
    }

    @Override
    @Transactional
    public void removeMember(String userId, String workspaceId, String targetUserId) {
        if (!userId.equals(targetUserId)) {
            workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.ADMIN);
        }

        workspaceMemberMapper.delete(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, workspaceId)
                        .eq(WorkspaceMember::getUserId, targetUserId));

        auditService.log(workspaceId, userId, "workspace.member.removed", "workspace", targetUserId);
    }

    @Override
    @Transactional
    public void inviteMember(String userId, String workspaceId, InviteMemberRequest request) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.ADMIN);

        Profile targetUser = profileMapper.selectOne(
                new LambdaQueryWrapper<Profile>().eq(Profile::getEmail, request.email()));

        WorkspaceInvitation invitation = new WorkspaceInvitation();
        invitation.setWorkspaceId(workspaceId);
        invitation.setInvitedBy(userId);
        invitation.setInviteeEmail(request.email());
        invitation.setInviteeId(targetUser != null ? targetUser.getId() : null);
        invitation.setRole(request.role());
        invitation.setToken(UUID.randomUUID().toString());
        invitation.setStatus(InvitationStatus.PENDING.name());
        invitation.setExpiresAt(LocalDateTime.now().plusDays(7));
        invitationMapper.insert(invitation);

        auditService.log(workspaceId, userId, "workspace.member.invited", "workspace", request.email());
    }

    @Override
    @Transactional
    public void acceptInvitation(String invitationToken, String userId) {
        WorkspaceInvitation invitation = invitationMapper.selectOne(
                new LambdaQueryWrapper<WorkspaceInvitation>()
                        .eq(WorkspaceInvitation::getToken, invitationToken));

        if (invitation == null
                || invitation.getStatus() == null
                || !InvitationStatus.PENDING.name().equals(invitation.getStatus())) {
            throw BusinessExceptions.notFound("邀请");
        }

        if (invitation.getExpiresAt() != null && invitation.getExpiresAt().isBefore(LocalDateTime.now())) {
            invitation.setStatus(InvitationStatus.EXPIRED.name());
            invitationMapper.updateById(invitation);
            throw BusinessExceptions.conflict("邀请已过期");
        }

        WorkspaceMember existing = workspaceMemberMapper.selectOne(
                new LambdaQueryWrapper<WorkspaceMember>()
                        .eq(WorkspaceMember::getWorkspaceId, invitation.getWorkspaceId())
                        .eq(WorkspaceMember::getUserId, userId));
        if (existing != null) {
            throw BusinessExceptions.conflict("你已经是该工作空间的成员");
        }

        WorkspaceMember member = new WorkspaceMember();
        member.setWorkspaceId(invitation.getWorkspaceId());
        member.setUserId(userId);
        member.setRole(invitation.getRole() != null ? invitation.getRole() : WorkspaceRole.MEMBER.name());
        member.setJoinedAt(LocalDateTime.now());
        workspaceMemberMapper.insert(member);

        invitation.setStatus(InvitationStatus.ACCEPTED.name());
        invitationMapper.updateById(invitation);
    }

    private WorkspaceDto toDto(Workspace ws, String role, long memberCount, long contractCount) {
        return new WorkspaceDto(ws.getId(), ws.getName(), ws.getSlug(),
                role, memberCount, contractCount, ws.getCreatedAt());
    }

    private String generateSlug(String name) {
        String base = name.replaceAll("[^a-zA-Z0-9\\u4e00-\\u9fa5]", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
        if (base.isEmpty()) {
            base = "workspace";
        }
        return base + "-" + UUID.randomUUID().toString().substring(0, 8);
    }
}
