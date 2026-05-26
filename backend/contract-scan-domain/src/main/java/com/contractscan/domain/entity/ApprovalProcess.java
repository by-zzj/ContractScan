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
@TableName("approval_processes")
public class ApprovalProcess {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("contract_id")
    private String contractId;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("created_by")
    private String createdBy;

    private String title;

    private String status;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
