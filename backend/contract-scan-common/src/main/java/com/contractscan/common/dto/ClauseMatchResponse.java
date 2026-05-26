package com.contractscan.common.dto;

public record ClauseMatchResponse(
        String clauseId,
        String title,
        double similarityScore
) {}
