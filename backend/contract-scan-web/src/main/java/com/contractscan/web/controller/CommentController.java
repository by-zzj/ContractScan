package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.ClauseComment;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.ClauseCommentMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}/clauses/{clauseId}/comments")
public class CommentController {

    private final ClauseCommentMapper commentMapper;
    private final WorkspaceMemberMapper memberMapper;

    public CommentController(ClauseCommentMapper commentMapper, WorkspaceMemberMapper memberMapper) {
        this.commentMapper = commentMapper;
        this.memberMapper = memberMapper;
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<CommentResponse>>> listComments(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @PathVariable String clauseId) {
        List<ClauseComment> comments = commentMapper.selectList(
                new LambdaQueryWrapper<ClauseComment>()
                        .eq(ClauseComment::getClauseId, clauseId)
                        .orderByAsc(ClauseComment::getCreatedAt));
        List<CommentResponse> response = comments.stream()
                .map(CommentResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<CommentResponse>> createComment(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @PathVariable String clauseId,
            @Valid @RequestBody CreateCommentRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ClauseComment comment = new ClauseComment();
        comment.setClauseId(clauseId);
        comment.setContractId(contractId);
        comment.setWorkspaceId(workspaceId);
        comment.setAuthorId(userId);
        comment.setBody(request.content());
        comment.setCreatedAt(LocalDateTime.now());
        commentMapper.insert(comment);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(CommentResponse.from(comment)));
    }

    @DeleteMapping("/{commentId}")
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId,
            @PathVariable String clauseId,
            @PathVariable String commentId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ClauseComment comment = commentMapper.selectById(commentId);
        if (comment == null || !comment.getClauseId().equals(clauseId)) {
            throw BusinessExceptions.notFound("评论");
        }

        // Only the author or a workspace admin can delete
        if (!comment.getAuthorId().equals(userId)) {
            WorkspaceMember member = memberMapper.selectOne(
                    new LambdaQueryWrapper<WorkspaceMember>()
                            .eq(WorkspaceMember::getWorkspaceId, workspaceId)
                            .eq(WorkspaceMember::getUserId, userId));
            if (member == null || (!WorkspaceRole.ADMIN.name().equals(member.getRole())
                    && !WorkspaceRole.OWNER.name().equals(member.getRole()))) {
                throw BusinessExceptions.forbidden();
            }
        }

        commentMapper.deleteById(commentId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    public record CreateCommentRequest(
            @NotBlank String content
    ) {}

    public record CommentResponse(
            String id,
            String authorId,
            String body,
            LocalDateTime createdAt,
            LocalDateTime editedAt
    ) {
        public static CommentResponse from(ClauseComment comment) {
            return new CommentResponse(
                    comment.getId(),
                    comment.getAuthorId(),
                    comment.getBody(),
                    comment.getCreatedAt(),
                    comment.getEditedAt()
            );
        }
    }
}
