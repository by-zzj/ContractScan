package com.contractscan.service.workspace;

import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.AppException;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("WorkspaceAuthService")
class WorkspaceAuthServiceTest {

    @Mock
    WorkspaceMemberMapper workspaceMemberMapper;

    @InjectMocks
    WorkspaceAuthService workspaceAuthService;

    private static final String USER_ID = "user-001";
    private static final String WORKSPACE_ID = "ws-001";

    @Nested
    @DisplayName("requireWorkspaceMembership")
    class RequireWorkspaceMembershipTests {

        @Test
        @DisplayName("allows member with sufficient role")
        void shouldAllowMemberWithSufficientRole() {
            WorkspaceMember member = new WorkspaceMember();
            member.setUserId(USER_ID);
            member.setWorkspaceId(WORKSPACE_ID);
            member.setRole(WorkspaceRole.OWNER.name());

            when(workspaceMemberMapper.selectOne(any())).thenReturn(member);

            // should not throw
            workspaceAuthService.requireWorkspaceMembership(USER_ID, WORKSPACE_ID, WorkspaceRole.VIEWER);

            verify(workspaceMemberMapper).selectOne(any());
        }

        @Test
        @DisplayName("throws forbidden when member role is too low")
        void shouldThrowForbiddenWhenRoleTooLow() {
            WorkspaceMember member = new WorkspaceMember();
            member.setUserId(USER_ID);
            member.setWorkspaceId(WORKSPACE_ID);
            member.setRole(WorkspaceRole.VIEWER.name());

            when(workspaceMemberMapper.selectOne(any())).thenReturn(member);

            assertThatThrownBy(() ->
                    workspaceAuthService.requireWorkspaceMembership(USER_ID, WORKSPACE_ID, WorkspaceRole.ADMIN))
                    .isInstanceOf(AppException.class)
                    .extracting("statusCode")
                    .isEqualTo(403);
        }

        @Test
        @DisplayName("throws forbidden when user is not a member at all")
        void shouldThrowForbiddenWhenNotMember() {
            when(workspaceMemberMapper.selectOne(any())).thenReturn(null);

            assertThatThrownBy(() ->
                    workspaceAuthService.requireWorkspaceMembership(USER_ID, WORKSPACE_ID, WorkspaceRole.VIEWER))
                    .isInstanceOf(AppException.class)
                    .extracting("statusCode")
                    .isEqualTo(403);
        }

        @Test
        @DisplayName("allows member with exact required role")
        void shouldAllowMemberWithExactRole() {
            WorkspaceMember member = new WorkspaceMember();
            member.setUserId(USER_ID);
            member.setWorkspaceId(WORKSPACE_ID);
            member.setRole(WorkspaceRole.MEMBER.name());

            when(workspaceMemberMapper.selectOne(any())).thenReturn(member);

            // should not throw — MEMBER is at least MEMBER
            workspaceAuthService.requireWorkspaceMembership(USER_ID, WORKSPACE_ID, WorkspaceRole.MEMBER);

            verify(workspaceMemberMapper).selectOne(any());
        }
    }

    @Nested
    @DisplayName("getUserWorkspaceIds")
    class GetUserWorkspaceIdsTests {

        @Test
        @DisplayName("returns workspace IDs for the user")
        void shouldReturnWorkspaceIds() {
            WorkspaceMember member1 = new WorkspaceMember();
            member1.setUserId(USER_ID);
            member1.setWorkspaceId("ws-001");

            WorkspaceMember member2 = new WorkspaceMember();
            member2.setUserId(USER_ID);
            member2.setWorkspaceId("ws-002");

            when(workspaceMemberMapper.selectList(any())).thenReturn(List.of(member1, member2));

            List<String> result = workspaceAuthService.getUserWorkspaceIds(USER_ID);

            assertThat(result).containsExactly("ws-001", "ws-002");
        }

        @Test
        @DisplayName("returns empty list when user is not a member of any workspace")
        void shouldReturnEmptyListWhenNoMemberships() {
            when(workspaceMemberMapper.selectList(any())).thenReturn(List.of());

            List<String> result = workspaceAuthService.getUserWorkspaceIds(USER_ID);

            assertThat(result).isEmpty();
        }
    }
}
