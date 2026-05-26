package com.contractscan.common.dto;

public record ContractTagResponse(
        String id,
        String name,
        String color,
        int usageCount
) {}
