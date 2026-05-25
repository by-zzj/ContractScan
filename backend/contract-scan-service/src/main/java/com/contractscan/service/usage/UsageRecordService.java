package com.contractscan.service.usage;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.enums.SubscriptionTier;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.UsageRecord;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.UsageRecordMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class UsageRecordService {

    private final UsageRecordMapper usageRecordMapper;
    private final ContractMapper contractMapper;
    private final int freeTierMonthlyLimit;

    public UsageRecordService(UsageRecordMapper usageRecordMapper,
                              ContractMapper contractMapper,
                              @Value("${app.free-tier-monthly-limit}") int freeTierMonthlyLimit) {
        this.usageRecordMapper = usageRecordMapper;
        this.contractMapper = contractMapper;
        this.freeTierMonthlyLimit = freeTierMonthlyLimit;
    }

    @Transactional
    public void recordUsage(String workspaceId, String userId, String contractId,
                            String tier, int pageCount, int clauseCount) {
        UsageRecord record = new UsageRecord();
        record.setWorkspaceId(workspaceId);
        record.setUserId(userId);
        record.setContractId(contractId);
        record.setTier(tier);
        record.setPageCount(pageCount);
        record.setClauseCount(clauseCount);
        record.setCreatedAt(LocalDateTime.now());
        usageRecordMapper.insert(record);
    }

    public void checkQuota(String workspaceId, String tier) {
        if (!SubscriptionTier.FREE.name().equalsIgnoreCase(tier)) {
            return;
        }

        LocalDateTime monthStart = LocalDateTime.now()
                .withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);

        long count = contractMapper.selectCount(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId)
                        .eq(Contract::getStatus, ContractStatus.COMPLETED.name())
                        .ge(Contract::getCreatedAt, monthStart));

        if (count >= freeTierMonthlyLimit) {
            throw BusinessExceptions.quotaExceeded();
        }
    }

    public long getMonthlyUsage(String workspaceId) {
        LocalDateTime monthStart = LocalDateTime.now()
                .withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);

        return usageRecordMapper.selectCount(
                new LambdaQueryWrapper<UsageRecord>()
                        .eq(UsageRecord::getWorkspaceId, workspaceId)
                        .ge(UsageRecord::getCreatedAt, monthStart));
    }
}
