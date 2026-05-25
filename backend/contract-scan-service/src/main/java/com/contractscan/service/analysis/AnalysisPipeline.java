package com.contractscan.service.analysis;

import com.contractscan.common.enums.ContractStatus;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.common.util.HashUtil;
import com.contractscan.domain.entity.AiAnalysisCache;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.AiAnalysisCacheMapper;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.analysis.ai.AiProviderRouter;
import com.contractscan.service.analysis.ai.AiResponseParser;
import com.contractscan.service.analysis.ai.AiResponseParser.ParsedClause;
import com.contractscan.service.analysis.ai.ClauseChunker;
import com.contractscan.service.analysis.ai.DocumentParser;
import com.contractscan.service.audit.AuditService;
import com.contractscan.service.file.FileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AnalysisPipeline {

    private static final Logger log = LoggerFactory.getLogger(AnalysisPipeline.class);

    private final ContractMapper contractMapper;
    private final ContractClauseMapper clauseMapper;
    private final AiAnalysisCacheMapper cacheMapper;
    private final DocumentParser documentParser;
    private final ClauseChunker clauseChunker;
    private final AiProviderRouter router;
    private final AiResponseParser responseParser;
    private final FileStorageService fileStorageService;
    private final AuditService auditService;

    public AnalysisPipeline(ContractMapper contractMapper,
                            ContractClauseMapper clauseMapper,
                            AiAnalysisCacheMapper cacheMapper,
                            DocumentParser documentParser,
                            ClauseChunker clauseChunker,
                            AiProviderRouter router,
                            AiResponseParser responseParser,
                            FileStorageService fileStorageService,
                            AuditService auditService) {
        this.contractMapper = contractMapper;
        this.clauseMapper = clauseMapper;
        this.cacheMapper = cacheMapper;
        this.documentParser = documentParser;
        this.clauseChunker = clauseChunker;
        this.router = router;
        this.responseParser = responseParser;
        this.fileStorageService = fileStorageService;
        this.auditService = auditService;
    }

    @Async("analysisExecutor")
    @Transactional
    public void analyze(String contractId) {
        log.info("Starting analysis for contract={}", contractId);

        Contract contract = contractMapper.selectById(contractId);
        if (contract == null) {
            log.error("Contract not found: {}", contractId);
            return;
        }

        try {
            contract.setStatus(ContractStatus.ANALYZING.name());
            contractMapper.updateById(contract);

            byte[] fileBytes = downloadFile(contract);
            String fullText = documentParser.parse(fileBytes, contract.getFileType());
            List<String> clauses = clauseChunker.chunk(fullText);

            log.info("Parsed {} clauses from contract={}", clauses.size(), contractId);

            int highRisk = 0, mediumRisk = 0, lowRisk = 0;
            BigDecimal totalRisk = BigDecimal.ZERO;

            for (String clauseText : clauses) {
                ParsedClause parsed = analyzeClause(clauseText);
                saveClause(contractId, clauseText, parsed);

                switch (parsed.riskLevel()) {
                    case "HIGH" -> highRisk++;
                    case "MEDIUM" -> mediumRisk++;
                    case "LOW" -> lowRisk++;
                }
                totalRisk = totalRisk.add(parsed.riskScore());
            }

            int totalClauses = clauses.size();
            BigDecimal overallScore = totalClauses > 0
                    ? totalRisk.divide(BigDecimal.valueOf(totalClauses), 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            contract.setStatus(ContractStatus.COMPLETED.name());
            contract.setHighRiskCount(highRisk);
            contract.setMediumRiskCount(mediumRisk);
            contract.setLowRiskCount(lowRisk);
            contract.setOverallRiskScore(overallScore);
            contractMapper.updateById(contract);

            log.info("Analysis complete: contract={} clauses={} high={} medium={} low={} score={}",
                    contractId, totalClauses, highRisk, mediumRisk, lowRisk, overallScore);

            auditService.log(contract.getWorkspaceId(), contract.getUploadedBy(),
                    "contract.analyzed", "contract", contract.getFileName());

        } catch (Exception e) {
            log.error("Analysis failed for contract={}", contractId, e);
            contract.setStatus(ContractStatus.FAILED.name());
            contractMapper.updateById(contract);

            auditService.log(contract.getWorkspaceId(), contract.getUploadedBy(),
                    "contract.analysis.failed", "contract", contract.getFileName());
        }
    }

    private ParsedClause analyzeClause(String clauseText) {
        String clauseHash = HashUtil.sha256(clauseText);

        AiAnalysisCache cached = cacheMapper.selectById(clauseHash);
        if (cached != null) {
            cached.setHitCount(cached.getHitCount() + 1);
            cacheMapper.updateById(cached);
            return new ParsedClause(clauseHash, cached.getRiskLevel(), cached.getRiskScore(),
                    cached.getCategory(), cached.getExplanation(), cached.getSuggestion(),
                    cached.getSuggestedLanguage());
        }

        String rawResponse = router.analyze(clauseText);
        ParsedClause parsed = responseParser.parse(rawResponse, clauseText, clauseHash);

        AiAnalysisCache cacheEntry = new AiAnalysisCache();
        cacheEntry.setId(clauseHash);
        cacheEntry.setClauseHash(clauseHash);
        cacheEntry.setRiskLevel(parsed.riskLevel());
        cacheEntry.setRiskScore(parsed.riskScore());
        cacheEntry.setCategory(parsed.category());
        cacheEntry.setExplanation(parsed.explanation());
        cacheEntry.setSuggestion(parsed.suggestion());
        cacheEntry.setSuggestedLanguage(parsed.suggestedLanguage());
        cacheEntry.setHitCount(1);
        cacheEntry.setCreatedAt(LocalDateTime.now());
        cacheMapper.insert(cacheEntry);

        return parsed;
    }

    private void saveClause(String contractId, String clauseText, ParsedClause parsed) {
        ContractClause clause = new ContractClause();
        clause.setContractId(contractId);
        clause.setClauseText(clauseText.length() > 3000 ? clauseText.substring(0, 3000) : clauseText);
        clause.setClauseHash(parsed.clauseHash());
        clause.setRiskLevel(parsed.riskLevel());
        clause.setRiskScore(parsed.riskScore());
        clause.setCategory(parsed.category());
        clause.setExplanation(parsed.explanation());
        clause.setSuggestion(parsed.suggestion());
        clause.setSuggestedLanguage(parsed.suggestedLanguage());
        clause.setCreatedAt(LocalDateTime.now());
        clauseMapper.insert(clause);
    }

    private byte[] downloadFile(Contract contract) {
        return fileStorageService.downloadFileBytes(contract.getFilePath());
    }
}
