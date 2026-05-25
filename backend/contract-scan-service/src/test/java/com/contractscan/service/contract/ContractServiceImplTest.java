package com.contractscan.service.contract;

import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.Subscription;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.SubscriptionMapper;
import com.contractscan.domain.repository.ContractRepository;
import com.contractscan.service.audit.AuditService;
import com.contractscan.service.contract.dto.ContractDto;
import com.contractscan.service.contract.dto.ContractUploadResult;
import com.contractscan.service.contract.impl.ContractServiceImpl;
import com.contractscan.service.file.FileStorageService;
import com.contractscan.service.usage.UsageRecordService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("ContractServiceImpl")
class ContractServiceImplTest {

    @Mock ContractMapper contractMapper;
    @Mock ContractRepository contractRepository;
    @Mock FileStorageService fileStorageService;
    @Mock WorkspaceAuthService workspaceAuthService;
    @Mock AuditService auditService;
    @Mock UsageRecordService usageRecordService;
    @Mock SubscriptionMapper subscriptionMapper;

    @InjectMocks
    ContractServiceImpl contractService;

    private static final String USER_ID = "user-001";
    private static final String WS_ID = "ws-001";
    private static final String CONTRACT_ID = "contract-001";

    @Nested
    @DisplayName("createUpload")
    class CreateUploadTests {

        @Test
        @DisplayName("creates contract record and returns presigned upload URL")
        void shouldCreateContractAndReturnUploadUrl() {
            Subscription subscription = new Subscription();
            subscription.setTier("FREE");
            when(subscriptionMapper.selectById(WS_ID)).thenReturn(subscription);
            when(fileStorageService.generateUploadUrl(eq(WS_ID), any())).thenReturn("http://minio:9000/upload-url");
            when(contractMapper.insert(any(Contract.class))).thenAnswer(inv -> {
                Contract c = inv.getArgument(0);
                c.setId(CONTRACT_ID);
                return 1;
            });

            ContractUploadResult result = contractService.createUpload(
                    USER_ID, WS_ID, "contract.pdf", "pdf", 1024000L);

            assertThat(result.uploadUrl()).isEqualTo("http://minio:9000/upload-url");
            assertThat(result.contractId()).isNotBlank();

            ArgumentCaptor<Contract> captor = ArgumentCaptor.forClass(Contract.class);
            verify(contractMapper).insert(captor.capture());
            Contract saved = captor.getValue();
            assertThat(saved.getFileName()).isEqualTo("contract.pdf");
            assertThat(saved.getFileType()).isEqualTo("pdf");
            assertThat(saved.getStatus()).isEqualTo(ContractStatus.UPLOADING.name());
            assertThat(saved.getFileSize()).isEqualTo(1024000L);
            verify(workspaceAuthService).requireWorkspaceMembership(USER_ID, WS_ID, WorkspaceRole.MEMBER);
        }

        @Test
        @DisplayName("throws forbidden when user lacks member access")
        void shouldThrowForbidden() {
            doThrow(BusinessExceptions.forbidden())
                    .when(workspaceAuthService)
                    .requireWorkspaceMembership(USER_ID, WS_ID, WorkspaceRole.MEMBER);

            assertThatThrownBy(() -> contractService.createUpload(USER_ID, WS_ID, "file.pdf", "pdf", 1000L))
                    .isInstanceOf(BusinessExceptions.forbidden().getClass());
        }
    }

    @Nested
    @DisplayName("getContract")
    class GetContractTests {

        @Test
        @DisplayName("returns contract with download URL")
        void shouldReturnContractWithDownloadUrl() {
            Contract contract = createContract();
            when(contractMapper.selectById(CONTRACT_ID)).thenReturn(contract);
            when(fileStorageService.generateDownloadUrl(WS_ID, contract.getFilePath()))
                    .thenReturn("http://minio:9000/download-url");

            ContractDto result = contractService.getContract(USER_ID, WS_ID, CONTRACT_ID);

            assertThat(result.id()).isEqualTo(CONTRACT_ID);
            assertThat(result.fileName()).isEqualTo("contract.pdf");
            assertThat(result.downloadUrl()).isEqualTo("http://minio:9000/download-url");
        }

        @Test
        @DisplayName("throws notFound when contract belongs to different workspace")
        void shouldThrowNotFoundForWrongWorkspace() {
            Contract contract = createContract();
            contract.setWorkspaceId("other-ws");
            when(contractMapper.selectById(CONTRACT_ID)).thenReturn(contract);

            assertThatThrownBy(() -> contractService.getContract(USER_ID, WS_ID, CONTRACT_ID))
                    .isInstanceOf(BusinessExceptions.notFound("").getClass());
        }
    }

    private Contract createContract() {
        Contract contract = new Contract();
        contract.setId(CONTRACT_ID);
        contract.setWorkspaceId(WS_ID);
        contract.setUploadedBy(USER_ID);
        contract.setFileName("contract.pdf");
        contract.setFileType("pdf");
        contract.setFilePath("ws-001/file.pdf");
        contract.setFileSize(1024000L);
        contract.setStatus(ContractStatus.COMPLETED.name());
        contract.setOverallRiskScore(new BigDecimal("45.00"));
        contract.setHighRiskCount(1);
        contract.setMediumRiskCount(2);
        contract.setLowRiskCount(3);
        contract.setPageCount(10);
        contract.setCreatedAt(LocalDateTime.now());
        contract.setUpdatedAt(LocalDateTime.now());
        return contract;
    }
}
