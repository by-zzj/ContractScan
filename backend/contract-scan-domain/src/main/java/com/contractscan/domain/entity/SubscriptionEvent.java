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
@TableName("subscription_events")
public class SubscriptionEvent {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("event_type")
    private String eventType;

    @TableField("from_tier")
    private String fromTier;

    @TableField("to_tier")
    private String toTier;

    @TableField("stripe_subscription_id")
    private String stripeSubscriptionId;

    private LocalDateTime createdAt;
}
