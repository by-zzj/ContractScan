package com.contractscan.web.controller;

import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.analysis.AnalysisPipeline;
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

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AnalysisController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("AnalysisController")
class AnalysisControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean RateLimitService rateLimitService;
    @MockBean WorkspaceAuthService workspaceAuthService;
    @MockBean AnalysisPipeline analysisPipeline;
    @MockBean ContractClauseMapper clauseMapper;
    @MockBean ContractMapper contractMapper;

    private static final String USER_ID = "test-user-id";
    private static final String WORKSPACE_ID = "ws-1";
    private static final String CONTRACT_ID = "contract-1";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("POST /api/workspaces/{workspaceId}/contracts/{contractId}/analysis")
    class TriggerAnalysisTests {

        @Test
        @DisplayName("returns 202 when analysis is triggered")
        void shouldTriggerAnalysis() throws Exception {
            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/analysis"))
                    .andExpect(status().isAccepted())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isString());

            verify(analysisPipeline).analyze(CONTRACT_ID);
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts/{contractId}/analysis")
    class GetClausesTests {

        @Test
        @DisplayName("returns 200 with clause list")
        void shouldReturnClauses() throws Exception {
            ContractClause clause = new ContractClause();
            clause.setId("clause-1");
            clause.setContractId(CONTRACT_ID);
            clause.setClauseText("The parties agree that...");
            clause.setRiskLevel("HIGH");
            clause.setRiskScore(new BigDecimal("8.5"));
            clause.setCategory("Liability");
            clause.setExplanation("Unlimited liability clause detected");
            clause.setSuggestion("Consider adding a liability cap");
            clause.setPageNumber(3);
            clause.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));

            when(clauseMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(List.of(clause));

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/analysis"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].id").value("clause-1"))
                    .andExpect(jsonPath("$.data[0].contractId").value(CONTRACT_ID))
                    .andExpect(jsonPath("$.data[0].riskLevel").value("HIGH"))
                    .andExpect(jsonPath("$.data[0].riskScore").value(8.5))
                    .andExpect(jsonPath("$.data[0].category").value("Liability"))
                    .andExpect(jsonPath("$.data[0].pageNumber").value(3));
        }

        @Test
        @DisplayName("returns 200 with empty list when no clauses exist")
        void shouldReturnEmptyList() throws Exception {
            when(clauseMapper.selectList(any(LambdaQueryWrapper.class)))
                    .thenReturn(Collections.emptyList());

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/analysis"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isArray())
                    .andExpect(jsonPath("$.data").isEmpty());
        }
    }

    @Nested
    @DisplayName("PUT /api/workspaces/{workspaceId}/contracts/{contractId}/clauses/{clauseId}")
    class UpdateClauseTests {

        private static final String CLAUSE_ID = "clause-1";
        private static final String CLAUSE_URL = "/api/workspaces/" + WORKSPACE_ID
                + "/contracts/" + CONTRACT_ID + "/clauses/" + CLAUSE_ID;

        @Test
        @DisplayName("returns 200 with updated clause when updating userNote")
        void shouldUpdateClauseUserNote() throws Exception {
            ContractClause clause = new ContractClause();
            clause.setId(CLAUSE_ID);
            clause.setContractId(CONTRACT_ID);
            clause.setClauseText("Original text");
            clause.setRiskLevel("MEDIUM");
            clause.setRiskScore(new BigDecimal("5.0"));

            when(clauseMapper.selectById(CLAUSE_ID)).thenReturn(clause);
            when(clauseMapper.updateById(any(ContractClause.class))).thenReturn(1);

            mockMvc.perform(put(CLAUSE_URL)
                            .contentType("application/json")
                            .content("{\"userNote\":\"This clause looks acceptable\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(CLAUSE_ID))
                    .andExpect(jsonPath("$.data.userNote").value("This clause looks acceptable"));

            verify(clauseMapper).updateById(any(ContractClause.class));
        }

        @Test
        @DisplayName("returns 200 with updated clause when accepting risk")
        void shouldUpdateClauseAcceptRisk() throws Exception {
            ContractClause clause = new ContractClause();
            clause.setId(CLAUSE_ID);
            clause.setContractId(CONTRACT_ID);
            clause.setClauseText("Original text");
            clause.setRiskLevel("MEDIUM");
            clause.setRiskScore(new BigDecimal("5.0"));

            when(clauseMapper.selectById(CLAUSE_ID)).thenReturn(clause);
            when(clauseMapper.updateById(any(ContractClause.class))).thenReturn(1);

            mockMvc.perform(put(CLAUSE_URL)
                            .contentType("application/json")
                            .content("{\"isRiskAccepted\":true}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(CLAUSE_ID))
                    .andExpect(jsonPath("$.data.isRiskAccepted").value(true));
        }

        @Test
        @DisplayName("returns 200 with updated clause when changing risk level")
        void shouldUpdateClauseRiskLevel() throws Exception {
            ContractClause clause = new ContractClause();
            clause.setId(CLAUSE_ID);
            clause.setContractId(CONTRACT_ID);
            clause.setClauseText("Original text");
            clause.setRiskLevel("MEDIUM");
            clause.setRiskScore(new BigDecimal("5.0"));

            when(clauseMapper.selectById(CLAUSE_ID)).thenReturn(clause);
            when(clauseMapper.updateById(any(ContractClause.class))).thenReturn(1);

            mockMvc.perform(put(CLAUSE_URL)
                            .contentType("application/json")
                            .content("{\"riskLevel\":\"LOW\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.riskLevel").value("LOW"));
        }

        @Test
        @DisplayName("returns 404 when clause not found")
        void shouldReturnNotFoundForMissingClause() throws Exception {
            when(clauseMapper.selectById("nonexistent")).thenReturn(null);

            mockMvc.perform(put("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/clauses/nonexistent")
                            .contentType("application/json")
                            .content("{\"userNote\":\"note\"}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }

        @Test
        @DisplayName("returns 404 when clause belongs to different contract")
        void shouldReturnNotFoundForWrongContract() throws Exception {
            ContractClause clause = new ContractClause();
            clause.setId("clause-other");
            clause.setContractId("other-contract");
            clause.setClauseText("Some text");

            when(clauseMapper.selectById("clause-other")).thenReturn(clause);

            mockMvc.perform(put("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/clauses/clause-other")
                            .contentType("application/json")
                            .content("{\"userNote\":\"note\"}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts/{contractId}/analysis/status")
    class GetAnalysisStatusTests {

        @Test
        @DisplayName("returns 200 with status data")
        void shouldReturnAnalysisStatus() throws Exception {
            Contract contract = new Contract();
            contract.setId(CONTRACT_ID);
            contract.setWorkspaceId(WORKSPACE_ID);
            contract.setStatus("ANALYZED");
            contract.setHighRiskCount(3);
            contract.setMediumRiskCount(2);
            contract.setLowRiskCount(5);
            contract.setOverallRiskScore(new BigDecimal("7.5"));
            contract.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));
            contract.setUpdatedAt(LocalDateTime.of(2025, 1, 1, 12, 0));

            when(contractMapper.selectById(CONTRACT_ID)).thenReturn(contract);
            when(clauseMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(10L);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/analysis/status"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.contractId").value(CONTRACT_ID))
                    .andExpect(jsonPath("$.data.status").value("ANALYZED"))
                    .andExpect(jsonPath("$.data.clauseCount").value(10))
                    .andExpect(jsonPath("$.data.highRiskCount").value(3))
                    .andExpect(jsonPath("$.data.mediumRiskCount").value(2))
                    .andExpect(jsonPath("$.data.lowRiskCount").value(5))
                    .andExpect(jsonPath("$.data.overallRiskScore").value(7.5));
        }

        @Test
        @DisplayName("returns 404 when contract not found")
        void shouldReturnNotFoundForMissingContract() throws Exception {
            when(contractMapper.selectById("nonexistent")).thenReturn(null);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/nonexistent/analysis/status"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }

        @Test
        @DisplayName("returns 404 when contract belongs to different workspace")
        void shouldReturnNotFoundForWrongWorkspace() throws Exception {
            Contract contract = new Contract();
            contract.setId("contract-other");
            contract.setWorkspaceId("other-ws");
            contract.setStatus("UPLOADING");

            when(contractMapper.selectById("contract-other")).thenReturn(contract);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/contract-other/analysis/status"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }
    }

    @Nested
    @DisplayName("POST /api/workspaces/{workspaceId}/contracts/{contractId}/analysis/recover")
    class RecoverAnalysisTests {

        @Test
        @DisplayName("returns 202 when recovering a failed analysis")
        void shouldRecoverFailedAnalysis() throws Exception {
            Contract contract = new Contract();
            contract.setId(CONTRACT_ID);
            contract.setWorkspaceId(WORKSPACE_ID);
            contract.setStatus("FAILED");

            when(contractMapper.selectById(CONTRACT_ID)).thenReturn(contract);

            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/analysis/recover"))
                    .andExpect(status().isAccepted())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isString());

            verify(analysisPipeline).analyze(CONTRACT_ID);
        }

        @Test
        @DisplayName("returns 409 when contract status is not FAILED")
        void shouldReturnConflictWhenNotFailed() throws Exception {
            Contract contract = new Contract();
            contract.setId(CONTRACT_ID);
            contract.setWorkspaceId(WORKSPACE_ID);
            contract.setStatus("ANALYZED");

            when(contractMapper.selectById(CONTRACT_ID)).thenReturn(contract);

            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/" + CONTRACT_ID + "/analysis/recover"))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("CONFLICT"));
        }

        @Test
        @DisplayName("returns 404 when contract not found")
        void shouldReturnNotFoundForMissingContract() throws Exception {
            when(contractMapper.selectById("nonexistent")).thenReturn(null);

            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/nonexistent/analysis/recover"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }
    }
}
