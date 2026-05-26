package com.contractscan.service.contract;

import com.contractscan.common.dto.ContractVersionDto;
import com.contractscan.common.dto.VersionDiffResponse;

import java.util.List;

public interface ContractVersionService {

    List<ContractVersionDto> getVersionHistory(String userId, String contractId);

    VersionDiffResponse compareVersions(String userId, String contractId, int v1, int v2);
}
