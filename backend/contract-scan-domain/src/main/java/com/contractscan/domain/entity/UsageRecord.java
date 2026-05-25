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
@TableName("usage_records")
public class UsageRecord {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("contract_id")
    private String contractId;

    @TableField("user_id")
    private String userId;

    private String action;

    private String tier;

    @TableField("page_count")
    private Integer pageCount;

    @TableField("clause_count")
    private Integer clauseCount;

    @TableField("tokens_used")
    private Integer tokensUsed;

    @TableField("ai_model")
    private String aiModel;

    @TableField("ai_cost_cents")
    private Integer aiCostCents;

    private LocalDateTime createdAt;
}
