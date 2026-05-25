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
@TableName("workspace_invitations")
public class WorkspaceInvitation {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("invited_by")
    private String invitedBy;

    @TableField("invitee_email")
    private String inviteeEmail;

    @TableField("invitee_id")
    private String inviteeId;

    private String token;

    private String role;

    private String status;

    @TableField("expires_at")
    private LocalDateTime expiresAt;

    private LocalDateTime createdAt;
}
