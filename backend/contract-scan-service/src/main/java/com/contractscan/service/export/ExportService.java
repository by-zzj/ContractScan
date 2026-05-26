package com.contractscan.service.export;

public interface ExportService {

    byte[] exportContractExcel(String userId, String workspaceId, String contractId);

    byte[] exportContractPdf(String userId, String workspaceId, String contractId);
}
