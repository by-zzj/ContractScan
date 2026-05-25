package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName(value = "contract_clauses", autoResultMap = true)
public class ContractClause {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("contract_id")
    private String contractId;

    @TableField("clause_text")
    private String clauseText;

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

    @TableField("page_number")
    private Integer pageNumber;

    @TableField(value = "position_data", typeHandler = JacksonTypeHandler.class)
    private String positionData;

    @TableField("user_note")
    private String userNote;

    @TableField("is_risk_accepted")
    private Boolean isRiskAccepted;

    private LocalDateTime createdAt;
}
