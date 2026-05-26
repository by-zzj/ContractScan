package com.contractscan.service.annotation;

import com.contractscan.common.dto.AnnotationRequest;
import com.contractscan.common.dto.AnnotationResponse;

import java.util.List;

public interface AnnotationService {

    List<AnnotationResponse> getAnnotations(String contractId);

    AnnotationResponse createAnnotation(String userId, AnnotationRequest req);

    void deleteAnnotation(String annotationId, String userId);
}
