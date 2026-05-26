package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("obligations")
public class Obligation {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("contract_id")
    private String contractId;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("clause_id")
    private String clauseId;

    private String title;

    private String description;

    @TableField("obligation_type")
    private String obligationType;

    @TableField("due_date")
    private LocalDate dueDate;

    @TableField("completed_at")
    private LocalDateTime completedAt;

    private String status;

    private String priority;

    @TableField("assigned_to")
    private String assignedTo;

    @TableField("reminder_days")
    private Integer reminderDays;

    @TableField("last_reminded_at")
    private LocalDateTime lastRemindedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
