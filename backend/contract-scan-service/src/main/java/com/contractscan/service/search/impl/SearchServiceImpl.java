package com.contractscan.service.search.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.SearchResult;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.entity.DocumentAnnotation;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.DocumentAnnotationMapper;
import com.contractscan.service.search.SearchService;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SearchServiceImpl implements SearchService {

    private static final int MAX_SNIPPET_LENGTH = 200;

    private final ContractMapper contractMapper;
    private final ContractClauseMapper clauseMapper;
    private final DocumentAnnotationMapper annotationMapper;

    public SearchServiceImpl(ContractMapper contractMapper,
                              ContractClauseMapper clauseMapper,
                              DocumentAnnotationMapper annotationMapper) {
        this.contractMapper = contractMapper;
        this.clauseMapper = clauseMapper;
        this.annotationMapper = annotationMapper;
    }

    @Override
    public List<SearchResult> search(String workspaceId, String query, String type,
                                      int page, int pageSize) {
        boolean searchContracts = includeType(type, "contract");
        boolean searchClauses = includeType(type, "clause");
        boolean searchAnnotations = includeType(type, "annotation");

        Map<String, String> contractNames = buildContractNameMap(workspaceId);
        List<String> workspaceContractIds = new ArrayList<>(contractNames.keySet());

        List<SearchResult> results = new ArrayList<>();

        if (searchContracts) {
            List<Contract> contracts = contractMapper.selectList(
                    new LambdaQueryWrapper<Contract>()
                            .eq(Contract::getWorkspaceId, workspaceId)
                            .like(Contract::getFileName, query));
            for (Contract c : contracts) {
                String name = c.getFileName() != null ? c.getFileName() : "";
                results.add(new SearchResult(
                        c.getId(), "contract", name,
                        trimSnippet(name),
                        c.getId(), null, c.getCreatedAt()));
            }
        }

        if (searchClauses && !workspaceContractIds.isEmpty()) {
            List<ContractClause> clauses = clauseMapper.selectList(
                    new LambdaQueryWrapper<ContractClause>()
                            .in(ContractClause::getContractId, workspaceContractIds)
                            .like(ContractClause::getClauseText, query));
            for (ContractClause cl : clauses) {
                String text = cl.getClauseText() != null ? cl.getClauseText() : "";
                String contractName = contractNames.get(cl.getContractId());
                String title = contractName != null ? contractName + " - 条款" : "条款";
                results.add(new SearchResult(
                        cl.getId(), "clause", title,
                        trimSnippet(text),
                        cl.getContractId(), contractName, cl.getCreatedAt()));
            }
        }

        if (searchAnnotations && !workspaceContractIds.isEmpty()) {
            List<DocumentAnnotation> annotations = annotationMapper.selectList(
                    new LambdaQueryWrapper<DocumentAnnotation>()
                            .in(DocumentAnnotation::getContractId, workspaceContractIds)
                            .like(DocumentAnnotation::getContent, query));
            for (DocumentAnnotation a : annotations) {
                String content = a.getContent() != null ? a.getContent() : "";
                String contractName = contractNames.get(a.getContractId());
                String title = contractName != null ? contractName + " - 标注" : "标注";
                results.add(new SearchResult(
                        a.getId(), "annotation", title,
                        trimSnippet(content),
                        a.getContractId(), contractName,
                        a.getCreatedAt()));
            }
        }

        // Sort by createdAt descending
        results.sort(Comparator.comparing(SearchResult::createdAt,
                Comparator.nullsLast(Comparator.reverseOrder())));

        // Paginate
        int start = (page - 1) * pageSize;
        int end = Math.min(start + pageSize, results.size());
        if (start >= results.size()) {
            return List.of();
        }
        return results.subList(start, end);
    }

    @Override
    public long count(String workspaceId, String query, String type) {
        boolean searchContracts = includeType(type, "contract");
        boolean searchClauses = includeType(type, "clause");
        boolean searchAnnotations = includeType(type, "annotation");

        long total = 0;

        if (searchContracts) {
            total += contractMapper.selectCount(
                    new LambdaQueryWrapper<Contract>()
                            .eq(Contract::getWorkspaceId, workspaceId)
                            .like(Contract::getFileName, query));
        }

        if (searchClauses || searchAnnotations) {
            List<String> contractIds = contractMapper.selectList(
                            new LambdaQueryWrapper<Contract>()
                                    .select(Contract::getId)
                                    .eq(Contract::getWorkspaceId, workspaceId))
                    .stream()
                    .map(Contract::getId)
                    .toList();

            if (!contractIds.isEmpty()) {
                if (searchClauses) {
                    total += clauseMapper.selectCount(
                            new LambdaQueryWrapper<ContractClause>()
                                    .in(ContractClause::getContractId, contractIds)
                                    .like(ContractClause::getClauseText, query));
                }
                if (searchAnnotations) {
                    total += annotationMapper.selectCount(
                            new LambdaQueryWrapper<DocumentAnnotation>()
                                    .in(DocumentAnnotation::getContractId, contractIds)
                                    .like(DocumentAnnotation::getContent, query));
                }
            }
        }

        return total;
    }

    private Map<String, String> buildContractNameMap(String workspaceId) {
        return contractMapper.selectList(
                        new LambdaQueryWrapper<Contract>()
                                .select(Contract::getId, Contract::getFileName)
                                .eq(Contract::getWorkspaceId, workspaceId))
                .stream()
                .collect(Collectors.toMap(Contract::getId, Contract::getFileName));
    }

    private boolean includeType(String type, String target) {
        return type == null || type.isBlank() || type.equals(target);
    }

    private String trimSnippet(String text) {
        if (text == null || text.isEmpty()) {
            return "";
        }
        if (text.length() <= MAX_SNIPPET_LENGTH) {
            return text;
        }
        return text.substring(0, MAX_SNIPPET_LENGTH) + "...";
    }
}
