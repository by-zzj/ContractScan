package com.contractscan.service.clause.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.contractscan.common.dto.ClauseLibraryRequest;
import com.contractscan.common.dto.ClauseLibraryResponse;
import com.contractscan.common.dto.ClauseMatchResponse;
import com.contractscan.common.dto.TemplateRequest;
import com.contractscan.common.dto.TemplateResponse;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.common.util.JsonUtil;
import com.contractscan.domain.entity.ClauseLibrary;
import com.contractscan.domain.entity.ContractTemplate;
import com.contractscan.domain.mapper.ClauseLibraryMapper;
import com.contractscan.domain.mapper.ContractTemplateMapper;
import com.contractscan.service.clause.ClauseLibraryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ClauseLibraryServiceImpl implements ClauseLibraryService {

    private final ClauseLibraryMapper clauseLibraryMapper;
    private final ContractTemplateMapper templateMapper;

    public ClauseLibraryServiceImpl(ClauseLibraryMapper clauseLibraryMapper,
                                    ContractTemplateMapper templateMapper) {
        this.clauseLibraryMapper = clauseLibraryMapper;
        this.templateMapper = templateMapper;
    }

    @Override
    public List<ClauseLibraryResponse> searchLibrary(String workspaceId, String query, String category) {
        List<ClauseLibrary> results;
        if (query != null && !query.isBlank()) {
            results = clauseLibraryMapper.searchFulltext(workspaceId, query);
        } else {
            LambdaQueryWrapper<ClauseLibrary> wrapper = new LambdaQueryWrapper<>();
            wrapper.eq(ClauseLibrary::getWorkspaceId, workspaceId);
            if (category != null && !category.isBlank()) {
                wrapper.eq(ClauseLibrary::getCategory, category);
            }
            wrapper.orderByDesc(ClauseLibrary::getUpdatedAt);
            results = clauseLibraryMapper.selectList(wrapper);
        }

        // Further filter by category if both query and category provided
        if (query != null && !query.isBlank() && category != null && !category.isBlank()) {
            results = results.stream()
                    .filter(c -> category.equals(c.getCategory()))
                    .toList();
        }

        return results.stream().map(this::toClauseResponse).toList();
    }

    @Override
    @Transactional
    public ClauseLibraryResponse saveClause(String userId, String workspaceId, ClauseLibraryRequest req) {
        ClauseLibrary entity = new ClauseLibrary();
        entity.setWorkspaceId(workspaceId);
        entity.setCreatedBy(userId);
        entity.setTitle(req.title());
        entity.setContent(req.content());
        entity.setCategory(req.category());
        entity.setRiskLevel(req.riskLevel());
        entity.setIsPublic(req.isPublic());
        entity.setUsageCount(0);

        if (req.tags() != null && !req.tags().isEmpty()) {
            entity.setTags(JsonUtil.toJson(req.tags()));
        }

        clauseLibraryMapper.insert(entity);
        return toClauseResponse(entity);
    }

    @Override
    @Transactional
    public void deleteClause(String id) {
        ClauseLibrary entity = clauseLibraryMapper.selectById(id);
        if (entity == null) {
            throw BusinessExceptions.notFound("条款");
        }
        clauseLibraryMapper.deleteById(id);
    }

    @Override
    public List<ClauseMatchResponse> findMatchingClauses(String workspaceId, String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }

        Set<String> inputWords = tokenize(text);

        LambdaQueryWrapper<ClauseLibrary> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(ClauseLibrary::getWorkspaceId, workspaceId);
        List<ClauseLibrary> allClauses = clauseLibraryMapper.selectList(wrapper);

        List<ClauseMatchResponse> matches = new ArrayList<>();
        for (ClauseLibrary clause : allClauses) {
            Set<String> clauseWords = tokenize(clause.getTitle() + " " + clause.getContent());
            double similarity = cosineSimilarity(inputWords, clauseWords);
            if (similarity > 0.0) {
                matches.add(new ClauseMatchResponse(clause.getId(), clause.getTitle(), similarity));
            }
        }

        matches.sort(Comparator.comparingDouble(ClauseMatchResponse::similarityScore).reversed());
        // Return top 10 matches
        return matches.stream().limit(10).toList();
    }

    @Override
    @Transactional
    public TemplateResponse createTemplate(String userId, String workspaceId, TemplateRequest req) {
        ContractTemplate entity = new ContractTemplate();
        entity.setWorkspaceId(workspaceId);
        entity.setCreatedBy(userId);
        entity.setName(req.name());
        entity.setDescription(req.description());
        entity.setClauseIds(JsonUtil.toJson(req.clauseIds()));
        entity.setIsDefault(false);

        templateMapper.insert(entity);
        return toTemplateResponse(entity);
    }

    @Override
    public List<TemplateResponse> listTemplates(String workspaceId) {
        LambdaQueryWrapper<ContractTemplate> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(ContractTemplate::getWorkspaceId, workspaceId)
                .orderByDesc(ContractTemplate::getUpdatedAt);
        List<ContractTemplate> templates = templateMapper.selectList(wrapper);
        return templates.stream().map(this::toTemplateResponse).toList();
    }

    @Override
    public String generateDraftFromTemplate(String userId, String templateId) {
        ContractTemplate template = templateMapper.selectById(templateId);
        if (template == null) {
            throw BusinessExceptions.notFound("模板");
        }

        List<String> clauseIds = parseClauseIds(template.getClauseIds());
        if (clauseIds.isEmpty()) {
            return "";
        }

        List<ClauseLibrary> clauses = clauseLibraryMapper.selectBatchIds(clauseIds);
        StringBuilder draft = new StringBuilder();
        for (ClauseLibrary clause : clauses) {
            draft.append("## ").append(clause.getTitle()).append("\n\n");
            draft.append(clause.getContent()).append("\n\n");
        }
        return draft.toString().trim();
    }

    // ---- helper methods ----

    private ClauseLibraryResponse toClauseResponse(ClauseLibrary entity) {
        return new ClauseLibraryResponse(
                entity.getId(),
                entity.getWorkspaceId(),
                entity.getCreatedBy(),
                entity.getTitle(),
                entity.getContent(),
                entity.getCategory(),
                parseTags(entity.getTags()),
                entity.getRiskLevel(),
                entity.getUsageCount() != null ? entity.getUsageCount() : 0,
                entity.getIsPublic() != null && entity.getIsPublic(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    private TemplateResponse toTemplateResponse(ContractTemplate entity) {
        List<String> clauseIds = parseClauseIds(entity.getClauseIds());
        List<ClauseLibraryResponse> clauses = List.of();
        if (!clauseIds.isEmpty()) {
            List<ClauseLibrary> libraryClauses = clauseLibraryMapper.selectBatchIds(clauseIds);
            clauses = libraryClauses.stream().map(this::toClauseResponse).toList();
        }
        return new TemplateResponse(
                entity.getId(),
                entity.getWorkspaceId(),
                entity.getCreatedBy(),
                entity.getName(),
                entity.getDescription(),
                clauseIds,
                entity.getIsDefault() != null && entity.getIsDefault(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                clauses
        );
    }

    @SuppressWarnings("unchecked")
    private List<String> parseTags(String tagsJson) {
        if (tagsJson == null || tagsJson.isBlank()) {
            return List.of();
        }
        try {
            return JsonUtil.fromJson(tagsJson, List.class);
        } catch (Exception e) {
            return List.of();
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> parseClauseIds(String clauseIdsJson) {
        if (clauseIdsJson == null || clauseIdsJson.isBlank()) {
            return List.of();
        }
        try {
            return JsonUtil.fromJson(clauseIdsJson, List.class);
        } catch (Exception e) {
            return List.of();
        }
    }

    private Set<String> tokenize(String text) {
        if (text == null || text.isBlank()) {
            return Set.of();
        }
        // Simple tokenization: lowercase, split on non-word characters, filter short tokens
        return Arrays.stream(text.toLowerCase().split("[^a-zA-Z0-9\\u4e00-\\u9fff]+"))
                .filter(t -> t.length() >= 2)
                .collect(java.util.stream.Collectors.toSet());
    }

    private double cosineSimilarity(Set<String> a, Set<String> b) {
        if (a.isEmpty() && b.isEmpty()) {
            return 1.0;
        }
        if (a.isEmpty() || b.isEmpty()) {
            return 0.0;
        }
        Set<String> intersection = new HashSet<>(a);
        intersection.retainAll(b);
        double numerator = intersection.size();
        double denominator = Math.sqrt(a.size()) * Math.sqrt(b.size());
        return denominator == 0 ? 0.0 : numerator / denominator;
    }
}
