package com.contractscan.web.controller;

import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.contract.ContractService;
import com.contractscan.service.contract.dto.ContractDto;
import com.contractscan.service.contract.dto.ContractUploadResult;
import com.contractscan.service.file.FileStorageService;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import com.contractscan.web.security.JwtAuthFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ContractController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("ContractController")
class ContractControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean ContractService contractService;
    @MockBean ContractMapper contractMapper;
    @MockBean FileStorageService fileStorageService;
    @MockBean WorkspaceAuthService workspaceAuthService;
    @MockBean RateLimitService rateLimitService;

    private static final String USER_ID = "test-user-id";
    private static final String WORKSPACE_ID = "ws-1";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("POST /api/workspaces/{workspaceId}/contracts")
    class CreateUploadTests {

        @Test
        @DisplayName("returns 201 with upload result")
        void shouldCreateUpload() throws Exception {
            ContractUploadResult result = new ContractUploadResult(
                    "contract-1", "https://s3.example.com/upload/contract-1", "contracts/ws-1/contract-1.pdf");
            when(contractService.createUpload(eq(USER_ID), eq(WORKSPACE_ID),
                    eq("contract.pdf"), eq("application/pdf"), eq(2048L)))
                    .thenReturn(result);

            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID + "/contracts")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"fileName":"contract.pdf","fileType":"application/pdf","fileSize":2048}
                                """))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.contractId").value("contract-1"))
                    .andExpect(jsonPath("$.data.uploadUrl").value("https://s3.example.com/upload/contract-1"));

            verify(contractService).createUpload(eq(USER_ID), eq(WORKSPACE_ID),
                    eq("contract.pdf"), eq("application/pdf"), eq(2048L));
        }

        @Test
        @DisplayName("returns 400 when fileName is blank")
        void shouldReturnBadRequestForBlankFileName() throws Exception {
            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID + "/contracts")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"fileName":"","fileType":"application/pdf","fileSize":2048}
                                """))
                    .andExpect(status().isBadRequest());
        }

        @Test
        @DisplayName("returns 400 when fileSize is zero")
        void shouldReturnBadRequestForZeroFileSize() throws Exception {
            mockMvc.perform(post("/api/workspaces/" + WORKSPACE_ID + "/contracts")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"fileName":"contract.pdf","fileType":"application/pdf","fileSize":0}
                                """))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts")
    class ListContractsTests {

        @Test
        @DisplayName("returns 200 with contract list")
        void shouldReturnContractList() throws Exception {
            ContractDto dto = new ContractDto(
                    "contract-1", WORKSPACE_ID, "contract.pdf", "application/pdf",
                    2048L, 10, "ANALYZED", "HIGH",
                    3, 2, 1, "https://s3.example.com/contract-1",
                    LocalDateTime.of(2025, 1, 1, 10, 0),
                    LocalDateTime.of(2025, 1, 1, 12, 0));
            when(contractService.listContracts(eq(USER_ID), eq(WORKSPACE_ID),
                    any(), any(), anyString(), anyString(), anyInt(), anyInt()))
                    .thenReturn(List.of(dto));

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].id").value("contract-1"))
                    .andExpect(jsonPath("$.data[0].fileName").value("contract.pdf"))
                    .andExpect(jsonPath("$.data[0].overallRiskLevel").value("HIGH"))
                    .andExpect(jsonPath("$.data[0].highRiskCount").value(3));
        }

        @Test
        @DisplayName("returns 200 with empty list when no contracts exist")
        void shouldReturnEmptyList() throws Exception {
            when(contractService.listContracts(eq(USER_ID), eq(WORKSPACE_ID),
                    any(), any(), anyString(), anyString(), anyInt(), anyInt()))
                    .thenReturn(Collections.emptyList());

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").isArray())
                    .andExpect(jsonPath("$.data").isEmpty());
        }

        @Test
        @DisplayName("passes query parameters to service")
        void shouldPassQueryParameters() throws Exception {
            when(contractService.listContracts(eq(USER_ID), eq(WORKSPACE_ID),
                    eq("ANALYZED"), eq("contract"), eq("createdAt"), eq("desc"), eq(2), eq(10)))
                    .thenReturn(Collections.emptyList());

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts")
                            .param("status", "ANALYZED")
                            .param("search", "contract")
                            .param("sortBy", "createdAt")
                            .param("sortOrder", "desc")
                            .param("page", "2")
                            .param("pageSize", "10"))
                    .andExpect(status().isOk());

            verify(contractService).listContracts(eq(USER_ID), eq(WORKSPACE_ID),
                    eq("ANALYZED"), eq("contract"), eq("createdAt"), eq("desc"), eq(2), eq(10));
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts/{contractId}")
    class GetContractTests {

        @Test
        @DisplayName("returns 200 with contract details")
        void shouldReturnContract() throws Exception {
            ContractDto dto = new ContractDto(
                    "contract-1", WORKSPACE_ID, "contract.pdf", "application/pdf",
                    2048L, 10, "ANALYZED", "MEDIUM",
                    0, 2, 5, "https://s3.example.com/contract-1",
                    LocalDateTime.of(2025, 1, 1, 10, 0),
                    LocalDateTime.of(2025, 1, 1, 12, 0));
            when(contractService.getContract(USER_ID, WORKSPACE_ID, "contract-1")).thenReturn(dto);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts/contract-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value("contract-1"))
                    .andExpect(jsonPath("$.data.status").value("ANALYZED"))
                    .andExpect(jsonPath("$.data.overallRiskLevel").value("MEDIUM"))
                    .andExpect(jsonPath("$.data.lowRiskCount").value(5));
        }
    }

    @Nested
    @DisplayName("DELETE /api/workspaces/{workspaceId}/contracts/{contractId}")
    class DeleteContractTests {

        @Test
        @DisplayName("returns 200 when contract is deleted")
        void shouldDeleteContract() throws Exception {
            mockMvc.perform(delete("/api/workspaces/" + WORKSPACE_ID + "/contracts/contract-1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data").doesNotExist());

            verify(contractService).deleteContract(USER_ID, WORKSPACE_ID, "contract-1");
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces/{workspaceId}/contracts/{contractId}/download")
    class DownloadContractTests {

        @Test
        @DisplayName("returns 200 with download URL")
        void shouldReturnDownloadUrl() throws Exception {
            com.contractscan.domain.entity.Contract contract =
                    new com.contractscan.domain.entity.Contract();
            contract.setId("contract-1");
            contract.setWorkspaceId(WORKSPACE_ID);
            contract.setFilePath("ws-1/contract-1.pdf");

            when(contractMapper.selectById("contract-1")).thenReturn(contract);
            when(fileStorageService.generateDownloadUrl(WORKSPACE_ID, "ws-1/contract-1.pdf"))
                    .thenReturn("https://minio.example.com/download/contract-1");

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID + "/contracts/contract-1/download"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.downloadUrl")
                            .value("https://minio.example.com/download/contract-1"));

            verify(fileStorageService).generateDownloadUrl(WORKSPACE_ID, "ws-1/contract-1.pdf");
        }

        @Test
        @DisplayName("returns 404 when contract not found")
        void shouldReturnNotFoundForMissingContract() throws Exception {
            when(contractMapper.selectById("nonexistent")).thenReturn(null);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/nonexistent/download"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }

        @Test
        @DisplayName("returns 404 when contract belongs to different workspace")
        void shouldReturnNotFoundForWrongWorkspace() throws Exception {
            com.contractscan.domain.entity.Contract contract =
                    new com.contractscan.domain.entity.Contract();
            contract.setId("contract-1");
            contract.setWorkspaceId("other-ws");

            when(contractMapper.selectById("contract-1")).thenReturn(contract);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/contract-1/download"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }

        @Test
        @DisplayName("returns 404 when contract has no file path")
        void shouldReturnNotFoundForMissingFilePath() throws Exception {
            com.contractscan.domain.entity.Contract contract =
                    new com.contractscan.domain.entity.Contract();
            contract.setId("contract-1");
            contract.setWorkspaceId(WORKSPACE_ID);
            contract.setFilePath(null);

            when(contractMapper.selectById("contract-1")).thenReturn(contract);

            mockMvc.perform(get("/api/workspaces/" + WORKSPACE_ID
                            + "/contracts/contract-1/download"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        }
    }
}
