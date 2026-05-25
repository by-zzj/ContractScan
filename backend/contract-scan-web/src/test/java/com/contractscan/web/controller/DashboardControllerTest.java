package com.contractscan.web.controller;

import com.contractscan.domain.entity.AuditLog;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.entity.UsageRecord;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.AuditLogMapper;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.UsageRecordMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import com.contractscan.web.security.JwtAuthFilter;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DashboardController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("DashboardController")
class DashboardControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean RateLimitService rateLimitService;
    @MockBean WorkspaceAuthService workspaceAuthService;
    @MockBean ContractMapper contractMapper;
    @MockBean ContractClauseMapper clauseMapper;
    @MockBean WorkspaceMemberMapper memberMapper;
    @MockBean AuditLogMapper auditLogMapper;
    @MockBean UsageRecordMapper usageRecordMapper;

    private static final String USER_ID = "test-user-id";
    private static final String WORKSPACE_ID = "ws-1";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/dashboard/stats")
    class GetStatsTests {

        @Test
        @DisplayName("returns 200 with dashboard statistics")
        void shouldReturnStats() throws Exception {
            // Build contract entities for getContractIds() - first selectList call
            Contract contractForId = new Contract();
            contractForId.setId("contract-1");

            // Build recent contract entities - second selectList call
            Contract recentContract = new Contract();
            recentContract.setId("contract-1");
            recentContract.setWorkspaceId(WORKSPACE_ID);
            recentContract.setFileName("contract.pdf");
            recentContract.setStatus("ANALYZED");
            recentContract.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));

            // First call (getContractIds), second call (recent 5)
            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(List.of(contractForId))
                    .thenReturn(List.of(recentContract));

            when(clauseMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(5L);
            when(contractMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(2L);
            when(memberMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(3L);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/stats"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalContracts").value(1))
                    .andExpect(jsonPath("$.data.highRiskClauses").value(5))
                    .andExpect(jsonPath("$.data.pendingContracts").value(2))
                    .andExpect(jsonPath("$.data.memberCount").value(3))
                    .andExpect(jsonPath("$.data.recentContracts[0].id").value("contract-1"));
        }

        @Test
        @DisplayName("returns zeros when no contracts exist")
        void shouldReturnZerosForEmptyWorkspace() throws Exception {
            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(Collections.emptyList());

            when(clauseMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);
            when(contractMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);
            when(memberMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/stats"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalContracts").value(0))
                    .andExpect(jsonPath("$.data.highRiskClauses").value(0))
                    .andExpect(jsonPath("$.data.pendingContracts").value(0))
                    .andExpect(jsonPath("$.data.memberCount").value(0));
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/dashboard/risk-distribution")
    class GetRiskDistributionTests {

        @Test
        @DisplayName("returns 200 with risk distribution counts")
        void shouldReturnRiskDistribution() throws Exception {
            // Contract for getContractIds - first selectList call
            Contract contractForId = new Contract();
            contractForId.setId("contract-1");

            // Contract with risk counts for risk distribution - second selectList call
            Contract contractWithRisks = new Contract();
            contractWithRisks.setId("contract-1");
            contractWithRisks.setWorkspaceId(WORKSPACE_ID);
            contractWithRisks.setHighRiskCount(3);
            contractWithRisks.setMediumRiskCount(2);
            contractWithRisks.setLowRiskCount(1);

            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(List.of(contractForId))
                    .thenReturn(List.of(contractWithRisks));

            when(clauseMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(10L);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/risk-distribution"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.high").value(3))
                    .andExpect(jsonPath("$.data.medium").value(2))
                    .andExpect(jsonPath("$.data.low").value(1))
                    .andExpect(jsonPath("$.data.info").value(4)); // 10 - 3 - 2 - 1 = 4
        }

        @Test
        @DisplayName("returns zeros when no contracts exist")
        void shouldReturnZerosForEmptyWorkspace() throws Exception {
            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(Collections.emptyList());

            when(clauseMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/risk-distribution"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.high").value(0))
                    .andExpect(jsonPath("$.data.medium").value(0))
                    .andExpect(jsonPath("$.data.low").value(0))
                    .andExpect(jsonPath("$.data.info").value(0));
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/dashboard/audit-logs")
    class GetAuditLogsTests {

        @Test
        @DisplayName("returns 200 with paginated audit logs")
        void shouldReturnAuditLogs() throws Exception {
            AuditLog log1 = new AuditLog();
            log1.setId("log-1");
            log1.setWorkspaceId(WORKSPACE_ID);
            log1.setActorId(USER_ID);
            log1.setAction("LOGIN");
            log1.setResourceType("USER");
            log1.setResourceId(USER_ID);
            log1.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));

            AuditLog log2 = new AuditLog();
            log2.setId("log-2");
            log2.setWorkspaceId(WORKSPACE_ID);
            log2.setActorId(USER_ID);
            log2.setAction("ANALYZE");
            log2.setResourceType("CONTRACT");
            log2.setResourceId("contract-1");
            log2.setCreatedAt(LocalDateTime.of(2025, 1, 2, 10, 0));

            com.baomidou.mybatisplus.extension.plugins.pagination.Page<AuditLog> page =
                    new com.baomidou.mybatisplus.extension.plugins.pagination.Page<>(0, 20);
            page.setRecords(List.of(log1, log2));
            page.setTotal(2);

            when(auditLogMapper.selectPage(any(com.baomidou.mybatisplus.extension.plugins.pagination.Page.class),
                    any(LambdaQueryWrapper.class))).thenReturn(page);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/audit-logs"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.meta.total").value(2))
                    .andExpect(jsonPath("$.meta.page").value(0))
                    .andExpect(jsonPath("$.meta.pageSize").value(20))
                    .andExpect(jsonPath("$.data[0].id").value("log-1"))
                    .andExpect(jsonPath("$.data[0].action").value("LOGIN"))
                    .andExpect(jsonPath("$.data[1].id").value("log-2"))
                    .andExpect(jsonPath("$.data[1].action").value("ANALYZE"));
        }

        @Test
        @DisplayName("returns 200 with filtered audit logs when action param provided")
        void shouldReturnFilteredAuditLogs() throws Exception {
            AuditLog log = new AuditLog();
            log.setId("log-1");
            log.setWorkspaceId(WORKSPACE_ID);
            log.setActorId(USER_ID);
            log.setAction("LOGIN");
            log.setResourceType("USER");
            log.setResourceId(USER_ID);
            log.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));

            com.baomidou.mybatisplus.extension.plugins.pagination.Page<AuditLog> page =
                    new com.baomidou.mybatisplus.extension.plugins.pagination.Page<>(0, 20);
            page.setRecords(List.of(log));
            page.setTotal(1);

            when(auditLogMapper.selectPage(any(com.baomidou.mybatisplus.extension.plugins.pagination.Page.class),
                    any(LambdaQueryWrapper.class))).thenReturn(page);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/audit-logs")
                            .param("action", "LOGIN"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.meta.total").value(1))
                    .andExpect(jsonPath("$.data[0].action").value("LOGIN"));
        }

        @Test
        @DisplayName("returns 200 with empty list when no audit logs exist")
        void shouldReturnEmptyList() throws Exception {
            com.baomidou.mybatisplus.extension.plugins.pagination.Page<AuditLog> page =
                    new com.baomidou.mybatisplus.extension.plugins.pagination.Page<>(0, 20);
            page.setRecords(Collections.emptyList());
            page.setTotal(0);

            when(auditLogMapper.selectPage(any(com.baomidou.mybatisplus.extension.plugins.pagination.Page.class),
                    any(LambdaQueryWrapper.class))).thenReturn(page);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/audit-logs"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.meta.total").value(0))
                    .andExpect(jsonPath("$.data").isArray())
                    .andExpect(jsonPath("$.data").isEmpty());
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/dashboard/stats/usage")
    class GetUsageStatsTests {

        @Test
        @DisplayName("returns 200 with usage statistics")
        void shouldReturnUsageStats() throws Exception {
            Contract contractWithSize = new Contract();
            contractWithSize.setId("contract-1");
            contractWithSize.setFileSize(1024L);

            when(contractMapper.selectCount(any(LambdaQueryWrapper.class)))
                    .thenReturn(5L)   // contractsThisMonth
                    .thenReturn(42L); // totalContracts

            when(usageRecordMapper.selectCount(any(LambdaQueryWrapper.class)))
                    .thenReturn(12L)  // analysesThisMonth
                    .thenReturn(156L); // totalAnalyses

            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(List.of(contractWithSize));

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/stats/usage"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.contractsThisMonth").value(5))
                    .andExpect(jsonPath("$.data.analysesThisMonth").value(12))
                    .andExpect(jsonPath("$.data.totalContracts").value(42))
                    .andExpect(jsonPath("$.data.totalAnalyses").value(156))
                    .andExpect(jsonPath("$.data.storageBytes").value(1024));
        }

        @Test
        @DisplayName("returns zeros when no data exists")
        void shouldReturnZerosForEmptyData() throws Exception {
            when(contractMapper.selectCount(any(LambdaQueryWrapper.class)))
                    .thenReturn(0L)
                    .thenReturn(0L);

            when(usageRecordMapper.selectCount(any(LambdaQueryWrapper.class)))
                    .thenReturn(0L)
                    .thenReturn(0L);

            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(Collections.emptyList());

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/stats/usage"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.contractsThisMonth").value(0))
                    .andExpect(jsonPath("$.data.analysesThisMonth").value(0))
                    .andExpect(jsonPath("$.data.totalContracts").value(0))
                    .andExpect(jsonPath("$.data.totalAnalyses").value(0))
                    .andExpect(jsonPath("$.data.storageBytes").value(0));
        }

        @Test
        @DisplayName("handles null file sizes gracefully")
        void shouldHandleNullFileSizes() throws Exception {
            Contract contractNullSize = new Contract();
            contractNullSize.setId("contract-1");
            contractNullSize.setFileSize(null);

            when(contractMapper.selectCount(any(LambdaQueryWrapper.class)))
                    .thenReturn(1L)
                    .thenReturn(1L);

            when(usageRecordMapper.selectCount(any(LambdaQueryWrapper.class)))
                    .thenReturn(0L)
                    .thenReturn(0L);

            when(contractMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(List.of(contractNullSize));

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/dashboard/stats/usage"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.storageBytes").value(0));
        }
    }
}
