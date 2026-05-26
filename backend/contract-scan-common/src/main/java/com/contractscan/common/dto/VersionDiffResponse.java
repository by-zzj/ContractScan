package com.contractscan.common.dto;

import java.time.LocalDateTime;
import java.util.List;

public record VersionDiffResponse(
        String contractId,
        VersionInfo version1,
        VersionInfo version2,
        List<ClauseDiff> clauseDiffs
) {
    public record VersionInfo(int version, String fileName, LocalDateTime createdAt) {}

    public record ClauseDiff(
            String clauseText1,
            String clauseText2,
            String riskLevel1,
            String riskLevel2,
            String category,
            String changeType
    ) {}
}
