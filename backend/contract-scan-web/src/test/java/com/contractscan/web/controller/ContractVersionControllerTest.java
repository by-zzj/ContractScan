package com.contractscan.web.controller;

import com.contractscan.common.dto.ContractVersionDto;
import com.contractscan.common.dto.VersionDiffResponse;
import com.contractscan.common.dto.VersionDiffResponse.ClauseDiff;
import com.contractscan.common.dto.VersionDiffResponse.VersionInfo;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.contract.ContractVersionService;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.web.security.JwtAuthFilter;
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

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ContractVersionController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("ContractVersionController")
class ContractVersionControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean ContractVersionService contractVersionService;
    @MockBean RateLimitService rateLimitService;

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
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts/{contractId}/versions")
    class GetVersionHistoryTests {

        @Test
        @DisplayName("returns 200 with version history list")
        void shouldReturnVersionHistory() throws Exception {
            ContractVersionDto v1 = new ContractVersionDto(
                    CONTRACT_ID, 1, "contract-v1.pdf", "Initial upload", null,
                    LocalDateTime.of(2025, 1, 1, 10, 0));
            ContractVersionDto v2 = new ContractVersionDto(
                    "contract-2", 2, "contract-v2.pdf", "Updated clause 3", "{\"added\":2,\"removed\":1,\"modified\":3}",
                    LocalDateTime.of(2025, 1, 15, 14, 0));
            when(contractVersionService.getVersionHistory(eq(USER_ID), eq(CONTRACT_ID)))
                    .thenReturn(List.of(v1, v2));

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts/" + CONTRACT_ID + "/versions"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].contractId").value(CONTRACT_ID))
                    .andExpect(jsonPath("$.data[0].version").value(1))
                    .andExpect(jsonPath("$.data[0].fileName").value("contract-v1.pdf"))
                    .andExpect(jsonPath("$.data[0].versionNote").value("Initial upload"))
                    .andExpect(jsonPath("$.data[1].contractId").value("contract-2"))
                    .andExpect(jsonPath("$.data[1].version").value(2))
                    .andExpect(jsonPath("$.data[1].versionNote").value("Updated clause 3"));

            verify(contractVersionService).getVersionHistory(USER_ID, CONTRACT_ID);
        }

        @Test
        @DisplayName("returns 200 with empty list when no versions exist")
        void shouldReturnEmptyList() throws Exception {
            when(contractVersionService.getVersionHistory(eq(USER_ID), eq(CONTRACT_ID)))
                    .thenReturn(Collections.emptyList());

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts/" + CONTRACT_ID + "/versions"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isArray())
                    .andExpect(jsonPath("$.data").isEmpty());
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts/{contractId}/versions/compare")
    class CompareVersionsTests {

        @Test
        @DisplayName("returns 200 with version diff response")
        void shouldReturnVersionDiff() throws Exception {
            VersionDiffResponse diff = new VersionDiffResponse(
                    CONTRACT_ID,
                    new VersionInfo(1, "contract-v1.pdf", LocalDateTime.of(2025, 1, 1, 10, 0)),
                    new VersionInfo(2, "contract-v2.pdf", LocalDateTime.of(2025, 1, 15, 14, 0)),
                    List.of(
                            new ClauseDiff("Old clause text", "New clause text",
                                    "high", "low", "indemnification", "modified"),
                            new ClauseDiff("Unchanged clause", "Unchanged clause",
                                    "medium", "medium", "termination", "unchanged"),
                            new ClauseDiff(null, "New clause added",
                                    null, "low", "confidentiality", "added"),
                            new ClauseDiff("Removed clause text", null,
                                    "high", null, "payment_terms", "removed")));

            when(contractVersionService.compareVersions(eq(USER_ID), eq(CONTRACT_ID), eq(1), eq(2)))
                    .thenReturn(diff);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts/" + CONTRACT_ID + "/versions/compare")
                            .param("v1", "1")
                            .param("v2", "2"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.contractId").value(CONTRACT_ID))
                    .andExpect(jsonPath("$.data.version1.version").value(1))
                    .andExpect(jsonPath("$.data.version2.version").value(2))
                    .andExpect(jsonPath("$.data.clauseDiffs[0].changeType").value("modified"))
                    .andExpect(jsonPath("$.data.clauseDiffs[0].riskLevel1").value("high"))
                    .andExpect(jsonPath("$.data.clauseDiffs[0].riskLevel2").value("low"))
                    .andExpect(jsonPath("$.data.clauseDiffs[1].changeType").value("unchanged"))
                    .andExpect(jsonPath("$.data.clauseDiffs[2].changeType").value("added"))
                    .andExpect(jsonPath("$.data.clauseDiffs[3].changeType").value("removed"))
                    .andExpect(jsonPath("$.data.clauseDiffs[2].clauseText1").doesNotExist())
                    .andExpect(jsonPath("$.data.clauseDiffs[3].clauseText2").doesNotExist());

            verify(contractVersionService).compareVersions(USER_ID, CONTRACT_ID, 1, 2);
        }

        @Test
        @DisplayName("returns 200 with empty diffs when versions are identical")
        void shouldReturnEmptyDiffs() throws Exception {
            VersionDiffResponse diff = new VersionDiffResponse(
                    CONTRACT_ID,
                    new VersionInfo(1, "contract-v1.pdf", LocalDateTime.of(2025, 1, 1, 10, 0)),
                    new VersionInfo(1, "contract-v1.pdf", LocalDateTime.of(2025, 1, 1, 10, 0)),
                    Collections.emptyList());

            when(contractVersionService.compareVersions(eq(USER_ID), eq(CONTRACT_ID), eq(1), eq(1)))
                    .thenReturn(diff);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts/" + CONTRACT_ID + "/versions/compare")
                            .param("v1", "1")
                            .param("v2", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.clauseDiffs").isArray())
                    .andExpect(jsonPath("$.data.clauseDiffs").isEmpty());

            verify(contractVersionService).compareVersions(USER_ID, CONTRACT_ID, 1, 1);
        }
    }
}
