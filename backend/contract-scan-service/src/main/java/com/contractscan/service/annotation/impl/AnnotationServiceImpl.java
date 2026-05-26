package com.contractscan.service.annotation.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.AnnotationRequest;
import com.contractscan.common.dto.AnnotationResponse;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.common.util.JsonUtil;
import com.contractscan.domain.entity.DocumentAnnotation;
import com.contractscan.domain.mapper.DocumentAnnotationMapper;
import com.contractscan.service.annotation.AnnotationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class AnnotationServiceImpl implements AnnotationService {

    private final DocumentAnnotationMapper annotationMapper;

    public AnnotationServiceImpl(DocumentAnnotationMapper annotationMapper) {
        this.annotationMapper = annotationMapper;
    }

    @Override
    public List<AnnotationResponse> getAnnotations(String contractId) {
        LambdaQueryWrapper<DocumentAnnotation> query = new LambdaQueryWrapper<>();
        query.eq(DocumentAnnotation::getContractId, contractId)
                .orderByAsc(DocumentAnnotation::getCreatedAt);

        return annotationMapper.selectList(query).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public AnnotationResponse createAnnotation(String userId, AnnotationRequest req) {
        DocumentAnnotation entity = new DocumentAnnotation();
        entity.setContractId(req.contractId());
        entity.setUserId(userId);
        entity.setAnnotationType(req.annotationType());
        entity.setColor(req.color());
        entity.setAnnotationData(JsonUtil.toJson(req.position()));
        entity.setContent(req.content());

        if (req.riskInfo() != null) {
            entity.setRiskInfo(JsonUtil.toJson(req.riskInfo()));
        }

        annotationMapper.insert(entity);
        return toResponse(entity);
    }

    @Override
    @Transactional
    public void deleteAnnotation(String annotationId, String userId) {
        DocumentAnnotation entity = annotationMapper.selectById(annotationId);
        if (entity == null) {
            throw BusinessExceptions.notFound("标注");
        }
        if (!entity.getUserId().equals(userId)) {
            throw BusinessExceptions.forbidden();
        }
        annotationMapper.deleteById(annotationId);
    }

    @SuppressWarnings("unchecked")
    private AnnotationResponse toResponse(DocumentAnnotation entity) {
        return new AnnotationResponse(
                entity.getId(),
                entity.getContractId(),
                entity.getUserId(),
                entity.getAnnotationType(),
                entity.getColor(),
                entity.getAnnotationData() != null
                        ? JsonUtil.fromJson(entity.getAnnotationData(), Map.class)
                        : null,
                entity.getContent(),
                entity.getRiskInfo() != null
                        ? JsonUtil.fromJson(entity.getRiskInfo(), Map.class)
                        : null,
                entity.getCreatedAt()
        );
    }
}
