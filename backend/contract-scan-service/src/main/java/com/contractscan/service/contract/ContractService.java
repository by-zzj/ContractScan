package com.contractscan.service.contract;

import com.contractscan.domain.entity.Contract;
import com.contractscan.service.contract.dto.ContractUploadResult;
import com.contractscan.service.contract.dto.ContractDto;

import java.util.List;

public interface ContractService {

    ContractUploadResult createUpload(String userId, String workspaceId, String fileName, String fileType, long fileSize);

    ContractDto getContract(String userId, String workspaceId, String contractId);

    List<ContractDto> listContracts(String userId, String workspaceId, String status, String search,
                                    String sortBy, String sortOrder, int page, int pageSize);

    long countByStatus(String userId, String workspaceId, String status);

    long countContracts(String userId, String workspaceId, String status, String search);

    void deleteContract(String userId, String workspaceId, String contractId);
}
