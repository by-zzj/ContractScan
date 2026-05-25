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
@TableName("rate_limits")
public class RateLimit {

    @TableId(type = IdType.AUTO)
    private Long id;

    @TableField("rl_key")
    private String rlKey;

    @TableField("window_start")
    private LocalDateTime windowStart;

    private Integer count;

    private LocalDateTime createdAt;
}
