package com.contractscan.common.dto;

import java.time.LocalDateTime;
import java.util.Map;

public record AnnotationResponse(
        String id,
        String contractId,
        String userId,
        String annotationType,
        String color,
        Map<String, Object> position,
        String content,
        Map<String, Object> riskInfo,
        LocalDateTime createdAt
) {}
