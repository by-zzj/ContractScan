package com.contractscan.service.workspace;

import com.contractscan.service.workspace.dto.CreateWorkspaceRequest;
import com.contractscan.service.workspace.dto.InviteMemberRequest;
import com.contractscan.service.workspace.dto.MemberDto;
import com.contractscan.service.workspace.dto.WorkspaceDto;

import java.util.List;

public interface WorkspaceService {

    WorkspaceDto createWorkspace(String userId, CreateWorkspaceRequest request);

    List<WorkspaceDto> listUserWorkspaces(String userId);

    WorkspaceDto getWorkspace(String userId, String workspaceId);

    void deleteWorkspace(String userId, String workspaceId);

    List<MemberDto> listMembers(String userId, String workspaceId);

    void updateMemberRole(String userId, String workspaceId, String targetUserId, String role);

    void removeMember(String userId, String workspaceId, String targetUserId);

    void inviteMember(String userId, String workspaceId, InviteMemberRequest request);

    void acceptInvitation(String invitationToken, String userId);
}
