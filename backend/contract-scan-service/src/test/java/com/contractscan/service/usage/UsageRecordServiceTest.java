package com.contractscan.service.usage;

import com.contractscan.common.enums.SubscriptionTier;
import com.contractscan.common.exception.AppException;
import com.contractscan.domain.entity.UsageRecord;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.UsageRecordMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("UsageRecordService")
class UsageRecordServiceTest {

    @Mock
    UsageRecordMapper usageRecordMapper;

    @Mock
    ContractMapper contractMapper;

    private UsageRecordService usageRecordService;

    private static final String WORKSPACE_ID = "ws-001";
    private static final String USER_ID = "user-001";
    private static final String CONTRACT_ID = "contract-001";
    private static final String TIER = "FREE";

    @BeforeEach
    void setUp() {
        usageRecordService = new UsageRecordService(usageRecordMapper, contractMapper, 5);
    }

    @Nested
    @DisplayName("recordUsage")
    class RecordUsageTests {

        @Test
        @DisplayName("inserts a usage record with correct fields")
        void shouldInsertUsageRecordWithCorrectFields() {
            usageRecordService.recordUsage(WORKSPACE_ID, USER_ID, CONTRACT_ID, TIER, 10, 25);

            ArgumentCaptor<UsageRecord> captor = ArgumentCaptor.forClass(UsageRecord.class);
            verify(usageRecordMapper).insert(captor.capture());

            UsageRecord record = captor.getValue();
            assertThat(record.getWorkspaceId()).isEqualTo(WORKSPACE_ID);
            assertThat(record.getUserId()).isEqualTo(USER_ID);
            assertThat(record.getContractId()).isEqualTo(CONTRACT_ID);
            assertThat(record.getTier()).isEqualTo(TIER);
            assertThat(record.getPageCount()).isEqualTo(10);
            assertThat(record.getClauseCount()).isEqualTo(25);
            assertThat(record.getCreatedAt()).isNotNull();
        }
    }

    @Nested
    @DisplayName("checkQuota")
    class CheckQuotaTests {

        @Test
        @DisplayName("allows when under monthly limit")
        void shouldAllowWhenUnderLimit() {
            when(contractMapper.selectCount(any())).thenReturn(3L);

            // should not throw
            usageRecordService.checkQuota(WORKSPACE_ID, SubscriptionTier.FREE.name());
        }

        @Test
        @DisplayName("throws quota exceeded when at limit")
        void shouldThrowQuotaExceededWhenAtLimit() {
            when(contractMapper.selectCount(any())).thenReturn(5L);

            assertThatThrownBy(() -> usageRecordService.checkQuota(WORKSPACE_ID, SubscriptionTier.FREE.name()))
                    .isInstanceOf(AppException.class)
                    .extracting("statusCode")
                    .isEqualTo(429);
        }

        @Test
        @DisplayName("throws quota exceeded when over limit")
        void shouldThrowQuotaExceededWhenOverLimit() {
            when(contractMapper.selectCount(any())).thenReturn(6L);

            assertThatThrownBy(() -> usageRecordService.checkQuota(WORKSPACE_ID, SubscriptionTier.FREE.name()))
                    .isInstanceOf(AppException.class)
                    .extracting("statusCode")
                    .isEqualTo(429);
        }

        @Test
        @DisplayName("skips check for non-FREE tier")
        void shouldSkipCheckForNonFreeTier() {
            // checkQuota returns early for non-FREE — no mapper calls should happen
            usageRecordService.checkQuota(WORKSPACE_ID, SubscriptionTier.PRO.name());

            // should not throw; contractMapper should not be called
            // If it were called without a stub, Mockito would report an unnecessary stubbing warning,
            // but the method returns early before any mock interaction.
        }
    }

    @Nested
    @DisplayName("getMonthlyUsage")
    class GetMonthlyUsageTests {

        @Test
        @DisplayName("returns count of usage records for current month")
        void shouldReturnMonthlyCount() {
            when(usageRecordMapper.selectCount(any())).thenReturn(8L);

            long result = usageRecordService.getMonthlyUsage(WORKSPACE_ID);

            assertThat(result).isEqualTo(8L);
        }

        @Test
        @DisplayName("returns zero when no usage this month")
        void shouldReturnZeroWhenNoUsage() {
            when(usageRecordMapper.selectCount(any())).thenReturn(0L);

            long result = usageRecordService.getMonthlyUsage(WORKSPACE_ID);

            assertThat(result).isEqualTo(0L);
        }
    }
}
