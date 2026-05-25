package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.UsageRecord;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UsageRecordMapper extends BaseMapper<UsageRecord> {
}
