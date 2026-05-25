package com.contractscan.service.ratelimit;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.domain.entity.RateLimit;
import com.contractscan.domain.mapper.RateLimitMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class RateLimitService {

    private static final Logger log = LoggerFactory.getLogger(RateLimitService.class);

    private final RateLimitMapper rateLimitMapper;

    public RateLimitService(RateLimitMapper rateLimitMapper) {
        this.rateLimitMapper = rateLimitMapper;
    }

    public boolean tryConsume(String key, int maxRequests, int windowSeconds) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime windowStart = now.minusSeconds(windowSeconds);

        // Atomic increment avoids TOCTOU race on existing window records
        int affected = rateLimitMapper.incrementIfWithinLimit(key, windowStart, maxRequests);
        if (affected > 0) {
            return true;
        }

        // Either no window record exists, or limit was exceeded
        RateLimit record = rateLimitMapper.selectOne(
                new LambdaQueryWrapper<RateLimit>()
                        .eq(RateLimit::getRlKey, key)
                        .ge(RateLimit::getWindowStart, windowStart));

        if (record != null) {
            return false; // limit exceeded
        }

        // No current window — try to insert a new one
        try {
            RateLimit newRecord = new RateLimit();
            newRecord.setRlKey(key);
            newRecord.setCount(1);
            newRecord.setWindowStart(now);
            newRecord.setCreatedAt(now);
            rateLimitMapper.insert(newRecord);
            return true;
        } catch (DuplicateKeyException e) {
            // Another thread created the window first — retry
            log.debug("Rate limit window insert race for key={}, retrying", key);
            return tryConsume(key, maxRequests, windowSeconds);
        }
    }
}
