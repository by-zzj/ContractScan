package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.domain.entity.ClauseComment;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.ClauseCommentMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import com.contractscan.web.security.JwtAuthFilter;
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
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CommentController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("CommentController")
class CommentControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean RateLimitService rateLimitService;
    @MockBean WorkspaceAuthService workspaceAuthService;
    @MockBean ClauseCommentMapper clauseCommentMapper;
    @MockBean WorkspaceMemberMapper workspaceMemberMapper;

    private static final String USER_ID = "test-user-id";
    private static final String WORKSPACE_ID = "ws-1";
    private static final String CONTRACT_ID = "contract-1";
    private static final String CLAUSE_ID = "clause-1";
    private static final String BASE_URL = "/api/workspaces/" + WORKSPACE_ID
            + "/contracts/" + CONTRACT_ID
            + "/clauses/" + CLAUSE_ID + "/comments";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("GET .../comments")
    class ListCommentsTests {

        @Test
        @DisplayName("returns 200 with comment list")
        void shouldReturnCommentList() throws Exception {
            ClauseComment comment = new ClauseComment();
            comment.setId("comment-1");
            comment.setClauseId(CLAUSE_ID);
            comment.setContractId(CONTRACT_ID);
            comment.setWorkspaceId(WORKSPACE_ID);
            comment.setAuthorId(USER_ID);
            comment.setBody("This clause needs review");
            comment.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));

            when(clauseCommentMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(List.of(comment));

            mockMvc.perform(get(BASE_URL))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].id").value("comment-1"))
                    .andExpect(jsonPath("$.data[0].body").value("This clause needs review"))
                    .andExpect(jsonPath("$.data[0].authorId").value(USER_ID));
        }

        @Test
        @DisplayName("returns 200 with empty list when no comments exist")
        void shouldReturnEmptyList() throws Exception {
            when(clauseCommentMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(Collections.emptyList());

            mockMvc.perform(get(BASE_URL))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isArray())
                    .andExpect(jsonPath("$.data").isEmpty());
        }
    }

    @Nested
    @DisplayName("POST .../comments")
    class CreateCommentTests {

        @Test
        @DisplayName("returns 201 with created comment")
        void shouldCreateComment() throws Exception {
            when(clauseCommentMapper.insert(any(ClauseComment.class))).thenAnswer(inv -> {
                ClauseComment c = inv.getArgument(0);
                c.setId("comment-1");
                return 1;
            });

            mockMvc.perform(post(BASE_URL)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"content":"This clause needs review"}
                                """))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value("comment-1"))
                    .andExpect(jsonPath("$.data.body").value("This clause needs review"))
                    .andExpect(jsonPath("$.data.authorId").value(USER_ID));

            verify(clauseCommentMapper).insert(any(ClauseComment.class));
        }

        @Test
        @DisplayName("returns 400 when content is blank")
        void shouldReturnBadRequestForBlankContent() throws Exception {
            mockMvc.perform(post(BASE_URL)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"content":""}
                                """))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("DELETE .../comments/{commentId}")
    class DeleteCommentTests {

        @Test
        @DisplayName("returns 200 when author deletes own comment")
        void shouldDeleteOwnComment() throws Exception {
            ClauseComment comment = new ClauseComment();
            comment.setId("comment-1");
            comment.setClauseId(CLAUSE_ID);
            comment.setContractId(CONTRACT_ID);
            comment.setWorkspaceId(WORKSPACE_ID);
            comment.setAuthorId(USER_ID);
            comment.setBody("My comment");

            when(clauseCommentMapper.selectById("comment-1")).thenReturn(comment);
            when(clauseCommentMapper.deleteById("comment-1")).thenReturn(1);

            mockMvc.perform(delete(BASE_URL + "/comment-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").doesNotExist());

            verify(clauseCommentMapper).deleteById("comment-1");
        }

        @Test
        @DisplayName("returns 200 when admin deletes another user's comment")
        void shouldAllowAdminToDeleteOthersComment() throws Exception {
            ClauseComment comment = new ClauseComment();
            comment.setId("comment-1");
            comment.setClauseId(CLAUSE_ID);
            comment.setAuthorId("other-user");

            WorkspaceMember adminMember = new WorkspaceMember();
            adminMember.setRole("ADMIN");

            when(clauseCommentMapper.selectById("comment-1")).thenReturn(comment);
            when(workspaceMemberMapper.selectOne(any(LambdaQueryWrapper.class)))
                    .thenReturn(adminMember);
            when(clauseCommentMapper.deleteById("comment-1")).thenReturn(1);

            mockMvc.perform(delete(BASE_URL + "/comment-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            verify(clauseCommentMapper).deleteById("comment-1");
        }

        @Test
        @DisplayName("returns 404 when comment does not exist")
        void shouldReturnNotFoundForMissingComment() throws Exception {
            when(clauseCommentMapper.selectById("nonexistent")).thenReturn(null);

            mockMvc.perform(delete(BASE_URL + "/nonexistent"))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("returns 404 when comment belongs to different clause")
        void shouldReturnNotFoundForDifferentClause() throws Exception {
            ClauseComment comment = new ClauseComment();
            comment.setId("comment-1");
            comment.setClauseId("other-clause");

            when(clauseCommentMapper.selectById("comment-1")).thenReturn(comment);

            mockMvc.perform(delete(BASE_URL + "/comment-1"))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("returns 403 when non-admin tries to delete other user's comment")
        void shouldReturnForbiddenForNonAdminDeletingOthersComment() throws Exception {
            ClauseComment comment = new ClauseComment();
            comment.setId("comment-1");
            comment.setClauseId(CLAUSE_ID);
            comment.setAuthorId("other-user");

            WorkspaceMember member = new WorkspaceMember();
            member.setRole("MEMBER");

            when(clauseCommentMapper.selectById("comment-1")).thenReturn(comment);
            when(workspaceMemberMapper.selectOne(any(LambdaQueryWrapper.class)))
                    .thenReturn(member);

            mockMvc.perform(delete(BASE_URL + "/comment-1"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
        }

        @Test
        @DisplayName("returns 403 when user is not a workspace member and tries to delete other's comment")
        void shouldReturnForbiddenWhenNotWorkspaceMemberDeletingOthersComment() throws Exception {
            ClauseComment comment = new ClauseComment();
            comment.setId("comment-1");
            comment.setClauseId(CLAUSE_ID);
            comment.setAuthorId("other-user");

            when(clauseCommentMapper.selectById("comment-1")).thenReturn(comment);
            when(workspaceMemberMapper.selectOne(any(LambdaQueryWrapper.class)))
                    .thenReturn(null);

            mockMvc.perform(delete(BASE_URL + "/comment-1"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
        }
    }
}
