package com.contractscan.web.controller;

import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.export.ExportService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.SecurityContextUtil;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/contracts/{contractId}/export")
public class ExportController {

    private final ExportService exportService;

    public ExportController(ExportService exportService) {
        this.exportService = exportService;
    }

    @GetMapping("/excel")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<byte[]> exportExcel(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        byte[] data = exportService.exportContractExcel(userId, workspaceId, contractId);

        String filename = encodeFilename("contract-analysis-" + contractId + ".xlsx");

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + filename)
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    @GetMapping("/pdf")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<byte[]> exportPdf(
            @PathVariable @WorkspaceId String workspaceId,
            @PathVariable String contractId) {
        String userId = SecurityContextUtil.getCurrentUserId();
        byte[] data = exportService.exportContractPdf(userId, workspaceId, contractId);

        String filename = encodeFilename("contract-report-" + contractId + ".pdf");

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + filename)
                .contentType(MediaType.APPLICATION_PDF)
                .body(data);
    }

    private String encodeFilename(String filename) {
        return URLEncoder.encode(filename, StandardCharsets.UTF_8)
                .replace("+", "%20");
    }
}
