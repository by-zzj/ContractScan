package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("clause_comments")
public class ClauseComment {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("clause_id")
    private String clauseId;

    @TableField("contract_id")
    private String contractId;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("author_id")
    private String authorId;

    @TableField("parent_comment_id")
    private String parentCommentId;

    private String body;

    @TableField("edited_at")
    private LocalDateTime editedAt;

    private LocalDateTime createdAt;
}
