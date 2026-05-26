package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.contract.ContractService;
import com.contractscan.service.contract.dto.ContractDto;
import com.contractscan.service.contract.dto.ContractUploadResult;
import com.contractscan.service.file.FileStorageService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts")
public class ContractController {

    private final ContractService contractService;
    private final ContractMapper contractMapper;
    private final FileStorageService fileStorageService;

    public ContractController(ContractService contractService,
                              ContractMapper contractMapper,
                              FileStorageService fileStorageService) {
        this.contractService = contractService;
        this.contractMapper = contractMapper;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping
    @RequireWorkspaceRole(WorkspaceRole.MEMBER)
    public ResponseEntity<ApiResponse<ContractUploadResult>> createUpload(
            @PathVariable @WorkspaceId String workspaceId,
            @Valid @RequestBody CreateUploadRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ContractUploadResult result = contractService.createUpload(
                userId, workspaceId, request.fileName(), request.fileType(), request.fileSize());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(result));
    }

    @GetMapping
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<ContractDto>>> listContracts(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        String userId = SecurityContextUtil.getCurrentUserId();
        List<ContractDto> contracts = contractService.listContracts(
                userId, workspaceId, status, search, sortBy, sortOrder, page, pageSize);
        long total = contractService.countContracts(userId, workspaceId, status, search);
        return ResponseEntity.ok(ApiResponse.collection(contracts, total, page, pageSize));
    }

    @GetMapping("/{contractId}")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<ContractDto>> getContract(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        ContractDto contract = contractService.getContract(userId, workspaceId, contractId);
        return ResponseEntity.ok(ApiResponse.ok(contract));
    }

    @DeleteMapping("/{contractId}")
    @RequireWorkspaceRole(WorkspaceRole.ADMIN)
    public ResponseEntity<ApiResponse<Void>> deleteContract(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        contractService.deleteContract(userId, workspaceId, contractId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping("/{contractId}/download")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<Map<String, String>>> downloadContract(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }
        if (contract.getFilePath() == null) {
            throw BusinessExceptions.notFound("合同文件路径");
        }
        String downloadUrl = fileStorageService.generateDownloadUrl(workspaceId, contract.getFilePath());
        return ResponseEntity.ok(ApiResponse.ok(Map.of("downloadUrl", downloadUrl)));
    }

    public record CreateUploadRequest(
            @NotBlank String fileName,
            @NotBlank String fileType,
            @Positive long fileSize
    ) {}
}
