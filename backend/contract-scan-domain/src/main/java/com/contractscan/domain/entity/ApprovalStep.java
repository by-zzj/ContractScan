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
@TableName("approval_steps")
public class ApprovalStep {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("process_id")
    private String processId;

    @TableField("step_order")
    private Integer stepOrder;

    @TableField("approver_id")
    private String approverId;

    private String status;

    private String comment;

    @TableField("decided_at")
    private LocalDateTime decidedAt;

    private LocalDateTime createdAt;
}
