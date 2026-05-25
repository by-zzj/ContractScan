package com.contractscan.service.workspace;

import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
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
import com.contractscan.service.workspace.dto.CreateWorkspaceRequest;
import com.contractscan.service.workspace.dto.MemberDto;
import com.contractscan.service.workspace.dto.WorkspaceDto;
import com.contractscan.service.workspace.impl.WorkspaceServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("WorkspaceServiceImpl")
class WorkspaceServiceImplTest {

    @Mock WorkspaceMapper workspaceMapper;
    @Mock WorkspaceMemberMapper workspaceMemberMapper;
    @Mock WorkspaceInvitationMapper invitationMapper;
    @Mock ProfileMapper profileMapper;
    @Mock ContractMapper contractMapper;
    @Mock WorkspaceAuthService workspaceAuthService;
    @Mock AuditService auditService;

    @InjectMocks
    WorkspaceServiceImpl workspaceService;

    private static final String USER_ID = "user-001";
    private static final String WS_ID = "ws-001";

    @Nested
    @DisplayName("createWorkspace")
    class CreateWorkspaceTests {

        @Test
        @DisplayName("creates workspace with OWNER membership")
        void shouldCreateWorkspaceWithOwnerRole() {
            CreateWorkspaceRequest request = new CreateWorkspaceRequest("My Workspace");

            WorkspaceDto result = workspaceService.createWorkspace(USER_ID, request);

            assertThat(result.name()).isEqualTo("My Workspace");
            assertThat(result.role()).isEqualTo(WorkspaceRole.OWNER.name());
            assertThat(result.memberCount()).isEqualTo(1);
            verify(workspaceMapper).insert(any(Workspace.class));
            verify(workspaceMemberMapper).insert(any(WorkspaceMember.class));
        }
    }

    @Nested
    @DisplayName("getWorkspace")
    class GetWorkspaceTests {

        @Test
        @DisplayName("returns workspace when user is a member")
        void shouldReturnWorkspace() {
            Workspace ws = new Workspace();
            ws.setId(WS_ID);
            ws.setName("Test WS");
            ws.setSlug("test-ws");
            ws.setCreatedAt(LocalDateTime.now());

            WorkspaceMember member = new WorkspaceMember();
            member.setRole(WorkspaceRole.ADMIN.name());

            when(workspaceMapper.selectById(WS_ID)).thenReturn(ws);
            when(workspaceMemberMapper.selectOne(any())).thenReturn(member);
            when(contractMapper.selectCount(any())).thenReturn(0L);
            when(workspaceMemberMapper.selectCount(any())).thenReturn(1L);

            WorkspaceDto result = workspaceService.getWorkspace(USER_ID, WS_ID);

            assertThat(result.id()).isEqualTo(WS_ID);
            assertThat(result.name()).isEqualTo("Test WS");
            verify(workspaceAuthService).requireWorkspaceMembership(USER_ID, WS_ID, WorkspaceRole.VIEWER);
        }

        @Test
        @DisplayName("throws forbidden when user is not a member")
        void shouldThrowForbidden() {
            doThrow(BusinessExceptions.forbidden())
                    .when(workspaceAuthService)
                    .requireWorkspaceMembership(USER_ID, WS_ID, WorkspaceRole.VIEWER);

            assertThatThrownBy(() -> workspaceService.getWorkspace(USER_ID, WS_ID))
                    .isInstanceOf(BusinessExceptions.forbidden().getClass());
        }
    }

    @Nested
    @DisplayName("listMembers")
    class ListMembersTests {

        @Test
        @DisplayName("returns members with profile info")
        void shouldReturnMembersWithProfiles() {
            WorkspaceMember member = new WorkspaceMember();
            member.setUserId(USER_ID);
            member.setRole(WorkspaceRole.OWNER.name());
            member.setJoinedAt(LocalDateTime.now());

            Profile profile = new Profile();
            profile.setId(USER_ID);
            profile.setEmail("test@test.com");
            profile.setFullName("Test User");

            when(workspaceMemberMapper.selectList(any())).thenReturn(List.of(member));
            when(profileMapper.selectById(USER_ID)).thenReturn(profile);

            List<MemberDto> members = workspaceService.listMembers(USER_ID, WS_ID);

            assertThat(members).hasSize(1);
            assertThat(members.get(0).email()).isEqualTo("test@test.com");
            assertThat(members.get(0).role()).isEqualTo(WorkspaceRole.OWNER.name());
        }
    }
}
