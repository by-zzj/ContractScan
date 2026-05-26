package com.contractscan.web.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApiResponse;
import com.contractscan.domain.entity.UsageRecord;
import com.contractscan.domain.mapper.UsageRecordMapper;
import com.contractscan.service.usage.UsageRecordService;
import com.contractscan.web.security.SecurityContextUtil;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/usage")
public class UsageController {

    private final UsageRecordService usageRecordService;
    private final UsageRecordMapper usageRecordMapper;

    public UsageController(UsageRecordService usageRecordService,
                            UsageRecordMapper usageRecordMapper) {
        this.usageRecordService = usageRecordService;
        this.usageRecordMapper = usageRecordMapper;
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUsageStats(@RequestParam String workspaceId) {
        long monthlyUsage = usageRecordService.getMonthlyUsage(workspaceId);

        LocalDateTime todayStart = LocalDateTime.now()
                .withHour(0).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime weekStart = todayStart.minusDays(7);

        long weeklyUsage = usageRecordMapper.selectCount(
                new LambdaQueryWrapper<UsageRecord>()
                        .eq(UsageRecord::getWorkspaceId, workspaceId)
                        .ge(UsageRecord::getCreatedAt, weekStart));
        long todayUsage = usageRecordMapper.selectCount(
                new LambdaQueryWrapper<UsageRecord>()
                        .eq(UsageRecord::getWorkspaceId, workspaceId)
                        .ge(UsageRecord::getCreatedAt, todayStart));

        long totalUsage = usageRecordMapper.selectCount(
                new LambdaQueryWrapper<UsageRecord>()
                        .eq(UsageRecord::getWorkspaceId, workspaceId));

        Map<String, Object> stats = new HashMap<>();
        stats.put("monthlyUsage", monthlyUsage);
        stats.put("weeklyUsage", weeklyUsage);
        stats.put("todayUsage", todayUsage);
        stats.put("totalUsage", totalUsage);
        return ResponseEntity.ok(ApiResponse.ok(stats));
    }

    @GetMapping("/records")
    public ResponseEntity<ApiResponse<List<UsageRecord>>> getUsageRecords(
            @RequestParam String workspaceId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        LambdaQueryWrapper<UsageRecord> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(UsageRecord::getWorkspaceId, workspaceId)
                .orderByDesc(UsageRecord::getCreatedAt);

        long total = usageRecordMapper.selectCount(wrapper);
        List<UsageRecord> records = usageRecordMapper.selectList(
                new com.baomidou.mybatisplus.extension.plugins.pagination.Page<>(page, pageSize), wrapper);

        return ResponseEntity.ok(ApiResponse.collection(records, total, page, pageSize));
    }
}
