package com.contractscan.common.dto;

public record ExportResponse(
        String downloadUrl,
        String fileName,
        String fileType
) {}
