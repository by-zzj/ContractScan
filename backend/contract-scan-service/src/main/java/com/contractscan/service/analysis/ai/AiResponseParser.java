package com.contractscan.service.analysis.ai;

import com.contractscan.common.enums.ClauseCategory;
import com.contractscan.common.enums.RiskLevel;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class AiResponseParser {

    private static final Logger log = LoggerFactory.getLogger(AiResponseParser.class);
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ParsedClause parse(String rawResponse, String clauseText, String clauseHash) {
        try {
            String content = extractContent(rawResponse);
            JsonNode json = findJsonObject(content);
            if (json == null) {
                return createFallback(clauseText, clauseHash);
            }

            String riskLevel = json.has("riskLevel") ? json.get("riskLevel").asText().toUpperCase() : "INFO";
            BigDecimal riskScore = json.has("riskScore")
                    ? BigDecimal.valueOf(json.get("riskScore").asDouble()) : BigDecimal.ZERO;
            String category = json.has("category") ? json.get("category").asText() : "其他";
            String explanation = json.has("explanation") ? json.get("explanation").asText() : null;
            String suggestion = json.has("suggestion") ? json.get("suggestion").asText() : null;
            String suggestedLanguage = json.has("suggestedLanguage") ? json.get("suggestedLanguage").asText() : null;

            RiskLevel level;
            try {
                level = RiskLevel.valueOf(riskLevel);
            } catch (IllegalArgumentException e) {
                level = RiskLevel.INFO;
            }

            ClauseCategory cat = ClauseCategory.fromString(category);

            return new ParsedClause(clauseHash, level.name(), riskScore, cat.name(),
                    explanation, suggestion, suggestedLanguage);
        } catch (Exception e) {
            log.warn("Failed to parse AI response, using fallback: {}", e.getMessage());
            return createFallback(clauseText, clauseHash);
        }
    }

    private String extractContent(String rawResponse) {
        try {
            JsonNode root = objectMapper.readTree(rawResponse);

            // DeepSeek format: choices[0].message.content
            if (root.has("choices") && root.get("choices").isArray()
                    && root.get("choices").size() > 0) {
                JsonNode message = root.get("choices").get(0).get("message");
                if (message != null && message.has("content")) {
                    return message.get("content").asText();
                }
            }

            // Claude format: content[0].text
            if (root.has("content") && root.get("content").isArray()
                    && root.get("content").size() > 0) {
                JsonNode firstContent = root.get("content").get(0);
                if (firstContent.has("text")) {
                    return firstContent.get("text").asText();
                }
            }
        } catch (Exception e) {
            // Not JSON, return raw response as-is
        }

        return rawResponse;
    }

    private JsonNode findJsonObject(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start >= 0 && end > start) {
            try {
                String jsonStr = text.substring(start, end + 1);
                return objectMapper.readTree(jsonStr);
            } catch (Exception e) {
                log.warn("Failed to parse JSON from text: {}", e.getMessage());
            }
        }
        return null;
    }

    private ParsedClause createFallback(String clauseText, String clauseHash) {
        return new ParsedClause(clauseHash, RiskLevel.INFO.name(), BigDecimal.ZERO,
                "其他", "AI分析未能解析，请人工审查", null, null);
    }

    public record ParsedClause(
            String clauseHash,
            String riskLevel,
            BigDecimal riskScore,
            String category,
            String explanation,
            String suggestion,
            String suggestedLanguage
    ) {}
}
