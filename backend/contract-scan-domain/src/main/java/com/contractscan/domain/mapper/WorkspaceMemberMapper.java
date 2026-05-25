package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.WorkspaceMember;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface WorkspaceMemberMapper extends BaseMapper<WorkspaceMember> {
}
