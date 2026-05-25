package com.contractscan.service.contract.dto;

public record ContractUploadResult(
        String contractId,
        String uploadUrl,
        String objectKey
) {}
