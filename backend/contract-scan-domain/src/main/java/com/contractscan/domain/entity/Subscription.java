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
@TableName("subscriptions")
public class Subscription {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("stripe_customer_id")
    private String stripeCustomerId;

    @TableField("stripe_subscription_id")
    private String stripeSubscriptionId;

    private String tier;

    private String status;

    @TableField("current_period_start")
    private LocalDateTime currentPeriodStart;

    @TableField("current_period_end")
    private LocalDateTime currentPeriodEnd;

    @TableField("canceled_at")
    private LocalDateTime canceledAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
