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
@TableName("document_annotations")
public class DocumentAnnotation {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    @TableField("contract_id")
    private String contractId;

    @TableField("user_id")
    private String userId;

    @TableField("annotation_type")
    private String annotationType;

    private String color;

    @TableField("annotation_data")
    private String annotationData;

    private String content;

    @TableField("risk_info")
    private String riskInfo;

    @TableField("created_at")
    private LocalDateTime createdAt;

    @TableField("updated_at")
    private LocalDateTime updatedAt;
}
