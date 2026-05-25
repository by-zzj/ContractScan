package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.domain.entity.Subscription;
import com.contractscan.domain.mapper.SubscriptionMapper;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import com.contractscan.service.workspace.WorkspaceService;
import com.contractscan.service.workspace.dto.CreateWorkspaceRequest;
import com.contractscan.service.workspace.dto.MemberDto;
import com.contractscan.service.workspace.dto.WorkspaceDto;
import com.contractscan.web.security.JwtAuthFilter;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(WorkspaceController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("WorkspaceController")
class WorkspaceControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean WorkspaceService workspaceService;
    @MockBean WorkspaceAuthService workspaceAuthService;
    @MockBean RateLimitService rateLimitService;
    @MockBean SubscriptionMapper subscriptionMapper;

    private static final String USER_ID = "test-user-id";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("GET /api/workspaces")
    class ListWorkspacesTests {

        @Test
        @DisplayName("returns 200 with workspace list")
        void shouldReturnWorkspaceList() throws Exception {
            WorkspaceDto dto = new WorkspaceDto(
                    "ws-1", "My Workspace", "my-workspace", "OWNER",
                    3L, 5L, LocalDateTime.of(2025, 1, 1, 10, 0));
            when(workspaceService.listUserWorkspaces(USER_ID)).thenReturn(List.of(dto));

            mockMvc.perform(get("/api/workspaces"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].id").value("ws-1"))
                    .andExpect(jsonPath("$.data[0].name").value("My Workspace"))
                    .andExpect(jsonPath("$.data[0].role").value("OWNER"));
        }

        @Test
        @DisplayName("returns 200 with empty list when user has no workspaces")
        void shouldReturnEmptyList() throws Exception {
            when(workspaceService.listUserWorkspaces(USER_ID)).thenReturn(Collections.emptyList());

            mockMvc.perform(get("/api/workspaces"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isArray())
                    .andExpect(jsonPath("$.data").isEmpty());
        }
    }

    @Nested
    @DisplayName("POST /api/workspaces")
    class CreateWorkspaceTests {

        @Test
        @DisplayName("returns 201 with created workspace")
        void shouldCreateWorkspace() throws Exception {
            WorkspaceDto dto = new WorkspaceDto(
                    "ws-new", "New Workspace", "new-workspace", "OWNER",
                    1L, 0L, LocalDateTime.of(2025, 1, 1, 10, 0));
            when(workspaceService.createWorkspace(eq(USER_ID), any(CreateWorkspaceRequest.class)))
                    .thenReturn(dto);

            mockMvc.perform(post("/api/workspaces")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"name":"New Workspace"}
                                """))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value("ws-new"))
                    .andExpect(jsonPath("$.data.name").value("New Workspace"));

            verify(workspaceService).createWorkspace(eq(USER_ID), any(CreateWorkspaceRequest.class));
        }

        @Test
        @DisplayName("rejects blank name with validation error")
        void shouldRejectBlankName() throws Exception {
            mockMvc.perform(post("/api/workspaces")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"name":""}
                                """))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}")
    class GetWorkspaceTests {

        @Test
        @DisplayName("returns 200 with workspace details")
        void shouldReturnWorkspace() throws Exception {
            WorkspaceDto dto = new WorkspaceDto(
                    "ws-1", "My Workspace", "my-workspace", "OWNER",
                    3L, 5L, LocalDateTime.of(2025, 1, 1, 10, 0));
            when(workspaceService.getWorkspace(USER_ID, "ws-1")).thenReturn(dto);

            mockMvc.perform(get("/api/workspaces/ws-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value("ws-1"))
                    .andExpect(jsonPath("$.data.slug").value("my-workspace"))
                    .andExpect(jsonPath("$.data.memberCount").value(3));
        }
    }

    @Nested
    @DisplayName("DELETE /api/workspaces/{workspaceId}")
    class DeleteWorkspaceTests {

        @Test
        @DisplayName("returns 200 when workspace is deleted")
        void shouldDeleteWorkspace() throws Exception {
            mockMvc.perform(delete("/api/workspaces/ws-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").doesNotExist());

            verify(workspaceService).deleteWorkspace(USER_ID, "ws-1");
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/members")
    class ListMembersTests {

        @Test
        @DisplayName("returns 200 with member list")
        void shouldReturnMembers() throws Exception {
            MemberDto member = new MemberDto(
                    "user-1", "test@test.com", "Test User",
                    null, "OWNER", "2025-01-01T10:00:00");
            when(workspaceService.listMembers(USER_ID, "ws-1")).thenReturn(List.of(member));

            mockMvc.perform(get("/api/workspaces/ws-1/members"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].userId").value("user-1"))
                    .andExpect(jsonPath("$.data[0].email").value("test@test.com"))
                    .andExpect(jsonPath("$.data[0].role").value("OWNER"));
        }
    }

    @Nested
    @DisplayName("PUT /api/workspaces/{workspaceId}/members/{targetUserId}")
    class UpdateMemberRoleTests {

        private static final String TARGET_USER_ID = "target-user-1";

        @Test
        @DisplayName("returns 200 when member role is updated")
        void shouldUpdateMemberRole() throws Exception {
            mockMvc.perform(put("/api/workspaces/ws-1/members/" + TARGET_USER_ID)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"role\":\"ADMIN\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").doesNotExist());

            verify(workspaceService).updateMemberRole(USER_ID, "ws-1", TARGET_USER_ID, "ADMIN");
        }

        @Test
        @DisplayName("returns appropriate error when member not found")
        void shouldReturnErrorWhenMemberNotFound() throws Exception {
            com.contractscan.common.exception.AppException ex =
                    com.contractscan.common.exception.BusinessExceptions.notFound("成员");
            doThrow(ex).when(workspaceService).updateMemberRole(USER_ID, "ws-1", TARGET_USER_ID, "MEMBER");

            mockMvc.perform(put("/api/workspaces/ws-1/members/" + TARGET_USER_ID)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"role\":\"MEMBER\"}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }
    }

    @Nested
    @DisplayName("DELETE /api/workspaces/{workspaceId}/members/{targetUserId}")
    class RemoveMemberTests {

        @Test
        @DisplayName("returns 200 when member is removed")
        void shouldRemoveMember() throws Exception {
            mockMvc.perform(delete("/api/workspaces/ws-1/members/target-user-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").doesNotExist());

            verify(workspaceService).removeMember(USER_ID, "ws-1", "target-user-1");
        }
    }

    @Nested
    @DisplayName("POST /api/workspaces/{workspaceId}/invitations")
    class InviteMemberTests {

        @Test
        @DisplayName("returns 201 when invitation is created")
        void shouldInviteMember() throws Exception {
            mockMvc.perform(post("/api/workspaces/ws-1/invitations")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"newuser@test.com\",\"role\":\"MEMBER\"}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").doesNotExist());

            verify(workspaceService).inviteMember(eq(USER_ID), eq("ws-1"),
                    any(com.contractscan.service.workspace.dto.InviteMemberRequest.class));
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/subscription")
    class GetSubscriptionTests {

        @Test
        @DisplayName("returns 200 with subscription info when exists")
        void shouldReturnSubscription() throws Exception {
            Subscription subscription = new Subscription();
            subscription.setId("sub-1");
            subscription.setWorkspaceId("ws-1");
            subscription.setStripeCustomerId("cus_123");
            subscription.setStripeSubscriptionId("sub_stripe_123");
            subscription.setTier("PRO");
            subscription.setStatus("ACTIVE");
            subscription.setCurrentPeriodStart(LocalDateTime.of(2025, 1, 1, 0, 0));
            subscription.setCurrentPeriodEnd(LocalDateTime.of(2025, 2, 1, 0, 0));
            subscription.setCanceledAt(null);
            subscription.setCreatedAt(LocalDateTime.of(2025, 1, 1, 0, 0));
            subscription.setUpdatedAt(LocalDateTime.of(2025, 1, 1, 0, 0));

            when(subscriptionMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(subscription);

            mockMvc.perform(get("/api/workspaces/ws-1/subscription"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.tier").value("PRO"))
                    .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                    .andExpect(jsonPath("$.data.currentPeriodStart").isNotEmpty())
                    .andExpect(jsonPath("$.data.currentPeriodEnd").isNotEmpty());
        }

        @Test
        @DisplayName("returns 200 with canceledAt when subscription is canceled")
        void shouldReturnSubscriptionWithCanceledAt() throws Exception {
            Subscription subscription = new Subscription();
            subscription.setId("sub-2");
            subscription.setWorkspaceId("ws-1");
            subscription.setTier("FREE");
            subscription.setStatus("CANCELED");
            subscription.setCurrentPeriodStart(LocalDateTime.of(2025, 1, 1, 0, 0));
            subscription.setCurrentPeriodEnd(LocalDateTime.of(2025, 2, 1, 0, 0));
            subscription.setCanceledAt(LocalDateTime.of(2025, 1, 15, 12, 0));
            subscription.setCreatedAt(LocalDateTime.of(2024, 6, 1, 0, 0));
            subscription.setUpdatedAt(LocalDateTime.of(2025, 1, 15, 12, 0));

            when(subscriptionMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(subscription);

            mockMvc.perform(get("/api/workspaces/ws-1/subscription"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.tier").value("FREE"))
                    .andExpect(jsonPath("$.data.status").value("CANCELED"))
                    .andExpect(jsonPath("$.data.canceledAt").isNotEmpty());
        }

        @Test
        @DisplayName("returns 404 when no subscription exists")
        void shouldReturn404WhenNoSubscription() throws Exception {
            when(subscriptionMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(null);

            mockMvc.perform(get("/api/workspaces/ws-1/subscription"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }
    }
}
