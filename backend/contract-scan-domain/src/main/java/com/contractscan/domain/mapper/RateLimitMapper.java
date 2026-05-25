package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.RateLimit;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface RateLimitMapper extends BaseMapper<RateLimit> {
}
