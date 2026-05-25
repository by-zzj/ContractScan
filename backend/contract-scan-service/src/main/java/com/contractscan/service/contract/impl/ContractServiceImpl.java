package com.contractscan.service.contract.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.enums.RiskLevel;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.common.util.HashUtil;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.repository.ContractRepository;
import com.contractscan.service.contract.ContractService;
import com.contractscan.service.contract.dto.ContractDto;
import com.contractscan.service.contract.dto.ContractUploadResult;
import com.contractscan.service.file.FileStorageService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ContractServiceImpl implements ContractService {

    private final ContractMapper contractMapper;
    private final ContractRepository contractRepository;
    private final FileStorageService fileStorageService;
    private final WorkspaceAuthService workspaceAuthService;

    public ContractServiceImpl(ContractMapper contractMapper,
                               ContractRepository contractRepository,
                               FileStorageService fileStorageService,
                               WorkspaceAuthService workspaceAuthService) {
        this.contractMapper = contractMapper;
        this.contractRepository = contractRepository;
        this.fileStorageService = fileStorageService;
        this.workspaceAuthService = workspaceAuthService;
    }

    @Override
    @Transactional
    public ContractUploadResult createUpload(String userId, String workspaceId,
                                             String fileName, String fileType, long fileSize) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.MEMBER);

        Contract contract = new Contract();
        contract.setWorkspaceId(workspaceId);
        contract.setUploadedBy(userId);
        contract.setFileName(fileName);
        contract.setFileType(fileType.toLowerCase());
        contract.setFileSize(fileSize);
        contract.setStatus(ContractStatus.UPLOADING.name());
        contract.setOverallRiskScore(BigDecimal.ZERO);
        contract.setHighRiskCount(0);
        contract.setMediumRiskCount(0);
        contract.setLowRiskCount(0);
        contractMapper.insert(contract);

        String uploadUrl = fileStorageService.generateUploadUrl(workspaceId, fileName);
        String objectKey = workspaceId + "/" + contract.getId() + "_" + fileName;

        return new ContractUploadResult(contract.getId(), uploadUrl, objectKey);
    }

    @Override
    public ContractDto getContract(String userId, String workspaceId, String contractId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);

        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }

        String downloadUrl = null;
        if (contract.getFilePath() != null) {
            downloadUrl = fileStorageService.generateDownloadUrl(workspaceId, contract.getFilePath());
        }

        return toDto(contract, downloadUrl);
    }

    @Override
    public List<ContractDto> listContracts(String userId, String workspaceId, String status,
                                           String search, String sortBy, String sortOrder,
                                           int page, int pageSize) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);

        IPage<Contract> result = contractRepository.findContractsWithFilters(
                workspaceId, status, search, sortBy, sortOrder, page, pageSize);

        return result.getRecords().stream()
                .map(c -> toDto(c, null))
                .toList();
    }

    @Override
    public long countByStatus(String userId, String workspaceId, String status) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);
        return contractRepository.countByWorkspaceAndStatus(workspaceId, status);
    }

    @Override
    @Transactional
    public void deleteContract(String userId, String workspaceId, String contractId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.ADMIN);

        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }

        if (contract.getFilePath() != null) {
            fileStorageService.deleteFile(contract.getFilePath());
        }
        contractMapper.deleteById(contractId);
    }

    private ContractDto toDto(Contract c, String downloadUrl) {
        return new ContractDto(
                c.getId(),
                c.getWorkspaceId(),
                c.getFileName(),
                c.getFileType(),
                c.getFileSize() != null ? c.getFileSize() : 0,
                c.getPageCount() != null ? c.getPageCount() : 0,
                c.getStatus(),
                riskScoreToLevel(c.getOverallRiskScore()),
                c.getHighRiskCount() != null ? c.getHighRiskCount() : 0,
                c.getMediumRiskCount() != null ? c.getMediumRiskCount() : 0,
                c.getLowRiskCount() != null ? c.getLowRiskCount() : 0,
                downloadUrl,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private String riskScoreToLevel(BigDecimal score) {
        if (score == null) return null;
        double v = score.doubleValue();
        if (v >= 70) return RiskLevel.HIGH.name();
        if (v >= 40) return RiskLevel.MEDIUM.name();
        if (v >= 10) return RiskLevel.LOW.name();
        return RiskLevel.INFO.name();
    }
}
