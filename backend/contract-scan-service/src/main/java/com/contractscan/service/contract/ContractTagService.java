package com.contractscan.service.contract;

import com.contractscan.common.dto.ContractTagResponse;

import java.util.List;

public interface ContractTagService {

    List<ContractTagResponse> listTags(String workspaceId);

    ContractTagResponse createTag(String userId, String workspaceId, String name, String color);

    void deleteTag(String workspaceId, String tagId);

    void updateContractTags(String userId, String workspaceId, String contractId, List<String> tagIds);
}
