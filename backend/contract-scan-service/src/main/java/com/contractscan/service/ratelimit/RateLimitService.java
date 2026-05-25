package com.contractscan.service.ratelimit;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.domain.entity.RateLimit;
import com.contractscan.domain.mapper.RateLimitMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class RateLimitService {

    private final RateLimitMapper rateLimitMapper;

    public RateLimitService(RateLimitMapper rateLimitMapper) {
        this.rateLimitMapper = rateLimitMapper;
    }

    public boolean tryConsume(String key, int maxRequests, int windowSeconds) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = now.minusSeconds(windowSeconds);

        RateLimit record = rateLimitMapper.selectOne(
                new LambdaQueryWrapper<RateLimit>()
                        .eq(RateLimit::getRlKey, key)
                        .ge(RateLimit::getWindowStart, windowStart));

        if (record == null) {
            record = new RateLimit();
            record.setRlKey(key);
            record.setCount(1);
            record.setWindowStart(now);
            record.setCreatedAt(now);
            rateLimitMapper.insert(record);
            return true;
        }

        if (record.getCount() >= maxRequests) {
            return false;
        }

        record.setCount(record.getCount() + 1);
        rateLimitMapper.updateById(record);
        return true;
    }
}
