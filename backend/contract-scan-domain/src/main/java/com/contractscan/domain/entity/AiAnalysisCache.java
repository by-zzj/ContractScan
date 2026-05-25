package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("ai_analysis_cache")
public class AiAnalysisCache {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("clause_hash")
    private String clauseHash;

    @TableField("risk_level")
    private String riskLevel;

    @TableField("risk_score")
    private BigDecimal riskScore;

    private String category;

    private String explanation;

    private String suggestion;

    @TableField("suggested_language")
    private String suggestedLanguage;

    @TableField("ai_model")
    private String aiModel;

    @TableField("hit_count")
    private Integer hitCount;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
