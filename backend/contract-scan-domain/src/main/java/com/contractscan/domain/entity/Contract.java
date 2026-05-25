package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("contracts")
public class Contract {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("workspace_id")
    private String workspaceId;

    @TableField("uploaded_by")
    private String uploadedBy;

    @TableField("file_name")
    private String fileName;

    @TableField("file_path")
    private String filePath;

    @TableField("file_size")
    private Long fileSize;

    @TableField("file_type")
    private String fileType;

    @TableField("file_hash")
    private String fileHash;

    @TableField("page_count")
    private Integer pageCount;

    private String status;

    @TableField("overall_risk_score")
    private BigDecimal overallRiskScore;

    @TableField("high_risk_count")
    private Integer highRiskCount;

    @TableField("medium_risk_count")
    private Integer mediumRiskCount;

    @TableField("low_risk_count")
    private Integer lowRiskCount;

    @TableLogic(value = "null", delval = "NOW()")
    @TableField("deleted_at")
    private LocalDateTime deletedAt;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
