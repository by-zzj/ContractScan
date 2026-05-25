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
@TableName("stripe_events")
public class StripeEvent {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("stripe_event_id")
    private String stripeEventId;

    @TableField("event_type")
    private String eventType;

    @TableField("raw_body")
    private String rawBody;

    @TableField("processed_at")
    private LocalDateTime processedAt;

    private LocalDateTime createdAt;
}
