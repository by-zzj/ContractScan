package com.contractscan.common.dto;

import java.time.LocalDateTime;

/** Unified search result across contracts, clauses, and annotations. */
public record SearchResult(
        String id,
        String type,
        String title,
        String snippet,
        String contractId,
        String contractName,
        LocalDateTime createdAt
) {}
