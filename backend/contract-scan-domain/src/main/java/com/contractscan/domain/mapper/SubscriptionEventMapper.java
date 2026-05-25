package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.SubscriptionEvent;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface SubscriptionEventMapper extends BaseMapper<SubscriptionEvent> {
}
