package com.contractscan.service.contract;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.BatchOperationResponse;
import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.analysis.AnalysisPipeline;
import com.contractscan.service.audit.AuditService;
import com.contractscan.service.file.FileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class BatchOperationService {

    private static final Logger log = LoggerFactory.getLogger(BatchOperationService.class);

    private final ContractMapper contractMapper;
    private final FileStorageService fileStorageService;
    private final AuditService auditService;
    private final AnalysisPipeline analysisPipeline;

    public BatchOperationService(ContractMapper contractMapper,
                                  FileStorageService fileStorageService,
                                  AuditService auditService,
                                  AnalysisPipeline analysisPipeline) {
        this.contractMapper = contractMapper;
        this.fileStorageService = fileStorageService;
        this.auditService = auditService;
        this.analysisPipeline = analysisPipeline;
    }

    @Transactional
    public BatchOperationResponse batchDelete(String workspaceId, String userId, List<String> contractIds) {
        if (contractIds == null || contractIds.isEmpty()) {
            throw BusinessExceptions.validationError(
                    List.of(new com.contractscan.common.exception.AppException.ErrorDetail(
                            "contractIds", "contractIds不能为空", "NOT_EMPTY"))
            );
        }

        List<String> failedIds = new ArrayList<>();
        int successCount = 0;

        LambdaQueryWrapper<Contract> query = new LambdaQueryWrapper<>();
        query.eq(Contract::getWorkspaceId, workspaceId)
                .in(Contract::getId, contractIds);
        List<Contract> existingContracts = contractMapper.selectList(query);

        Set<String> existingIds = new HashSet<>();
        for (Contract c : existingContracts) {
            existingIds.add(c.getId());
        }

        for (String contractId : contractIds) {
            if (!existingIds.contains(contractId)) {
                failedIds.add(contractId);
                log.warn("batchDelete: contract {} not found in workspace {}", contractId, workspaceId);
                continue;
            }
        }

        for (Contract contract : existingContracts) {
            try {
                if (contract.getFilePath() != null) {
                    fileStorageService.deleteFile(contract.getFilePath());
                }
                contractMapper.deleteById(contract.getId());
                auditService.log(workspaceId, userId, "contract.batch_deleted", "contract",
                        contract.getFileName());
                successCount++;
            } catch (Exception e) {
                log.error("batchDelete: failed to delete contract {}", contract.getId(), e);
                failedIds.add(contract.getId());
            }
        }

        return new BatchOperationResponse(successCount, failedIds.size(), failedIds);
    }

    public BatchOperationResponse batchReanalyze(String workspaceId, String userId, List<String> contractIds) {
        if (contractIds == null || contractIds.isEmpty()) {
            throw BusinessExceptions.validationError(
                    List.of(new com.contractscan.common.exception.AppException.ErrorDetail(
                            "contractIds", "contractIds不能为空", "NOT_EMPTY"))
            );
        }

        List<String> failedIds = new ArrayList<>();
        int successCount = 0;

        LambdaQueryWrapper<Contract> query = new LambdaQueryWrapper<>();
        query.eq(Contract::getWorkspaceId, workspaceId)
                .in(Contract::getId, contractIds);
        List<Contract> existingContracts = contractMapper.selectList(query);

        Set<String> existingIds = new HashSet<>();
        for (Contract c : existingContracts) {
            existingIds.add(c.getId());
        }

        for (String contractId : contractIds) {
            if (!existingIds.contains(contractId)) {
                failedIds.add(contractId);
                log.warn("batchReanalyze: contract {} not found in workspace {}", contractId, workspaceId);
            }
        }

        for (Contract contract : existingContracts) {
            try {
                contract.setStatus(ContractStatus.ANALYZING.name());
                contractMapper.updateById(contract);
                analysisPipeline.analyze(contract.getId());
                auditService.log(workspaceId, userId, "contract.batch_reanalyze", "contract",
                        contract.getFileName());
                successCount++;
            } catch (Exception e) {
                log.error("batchReanalyze: failed to trigger reanalysis for contract {}",
                        contract.getId(), e);
                failedIds.add(contract.getId());
            }
        }

        return new BatchOperationResponse(successCount, failedIds.size(), failedIds);
    }
}
