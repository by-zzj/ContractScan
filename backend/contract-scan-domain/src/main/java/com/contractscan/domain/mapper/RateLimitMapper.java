package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.RateLimit;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDateTime;

@Mapper
public interface RateLimitMapper extends BaseMapper<RateLimit> {

    @Update("UPDATE rate_limits SET count = count + 1 " +
            "WHERE rl_key = #{key} AND window_start >= #{windowStart} AND count < #{maxRequests}")
    int incrementIfWithinLimit(@Param("key") String key,
                               @Param("windowStart") LocalDateTime windowStart,
                               @Param("maxRequests") int maxRequests);
}
