package com.contractscan.domain.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@TableName("workspaces")
public class Workspace {

    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    private String name;

    private String slug;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
