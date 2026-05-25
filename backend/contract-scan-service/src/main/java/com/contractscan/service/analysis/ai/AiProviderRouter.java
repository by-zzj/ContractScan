package com.contractscan.service.analysis.ai;

import com.contractscan.common.exception.BusinessExceptions;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Component
public class AiProviderRouter {

    private static final Logger log = LoggerFactory.getLogger(AiProviderRouter.class);

    private final String deepseekApiKey;
    private final String deepseekBaseUrl;
    private final String deepseekModel;
    private final String anthropicApiKey;
    private final String anthropicModel;
    private final int timeoutMs;
    private final AiCircuitBreaker circuitBreaker;
    private final HttpClient httpClient;

    public AiProviderRouter(
            @Value("${ai.deepseek.api-key}") String deepseekApiKey,
            @Value("${ai.deepseek.base-url}") String deepseekBaseUrl,
            @Value("${ai.deepseek.model}") String deepseekModel,
            @Value("${ai.anthropic.api-key}") String anthropicApiKey,
            @Value("${ai.anthropic.model}") String anthropicModel,
            @Value("${ai.timeout-ms}") int timeoutMs,
            AiCircuitBreaker circuitBreaker) {
        this.deepseekApiKey = deepseekApiKey;
        this.deepseekBaseUrl = deepseekBaseUrl;
        this.deepseekModel = deepseekModel;
        this.anthropicApiKey = anthropicApiKey;
        this.anthropicModel = anthropicModel;
        this.timeoutMs = timeoutMs;
        this.circuitBreaker = circuitBreaker;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(timeoutMs))
                .build();
    }

    public String analyze(String clauseText) {
        try {
            return tryDeepSeek(clauseText);
        } catch (Exception e) {
            log.warn("DeepSeek failed, falling back to Claude: {}", e.getMessage());
            return tryClaude(clauseText);
        }
    }

    private String tryDeepSeek(String clauseText) {
        String provider = "deepseek";
        if (!circuitBreaker.allowRequest(provider)) {
            throw new RuntimeException("DeepSeek circuit breaker open");
        }

        try {
            String response = callApi(
                    deepseekBaseUrl + "/chat/completions",
                    deepseekApiKey,
                    buildDeepSeekBody(clauseText));
            circuitBreaker.recordSuccess(provider);
            return response;
        } catch (Exception e) {
            circuitBreaker.recordFailure(provider);
            throw new RuntimeException("DeepSeek API failed", e);
        }
    }

    private String tryClaude(String clauseText) {
        String provider = "claude";
        if (!circuitBreaker.allowRequest(provider)) {
            throw BusinessExceptions.aiServiceError("AI服务暂不可用，请稍后重试");
        }

        try {
            String response = callApi(
                    "https://api.anthropic.com/v1/messages",
                    anthropicApiKey,
                    buildClaudeBody(clauseText));
            circuitBreaker.recordSuccess(provider);
            return response;
        } catch (Exception e) {
            circuitBreaker.recordFailure(provider);
            throw BusinessExceptions.aiServiceError("AI服务调用失败");
        }
    }

    private String callApi(String url, String apiKey, String body) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .timeout(Duration.ofMillis(timeoutMs))
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                throw new RuntimeException("API returned status " + response.statusCode());
            }
            return response.body();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("AI API call interrupted", e);
        } catch (Exception e) {
            throw new RuntimeException("AI API call failed", e);
        }
    }

    private String buildDeepSeekBody(String clauseText) {
        String prompt = buildPrompt(clauseText);
        return """
            {
              "model": "%s",
              "messages": [
                {"role": "system", "content": "你是一个专业的合同审查AI，负责分析合同条款风险。请用JSON格式输出结果。"},
                {"role": "user", "content": "%s"}
              ],
              "temperature": 0.3,
              "max_tokens": 1024
            }
            """.formatted(deepseekModel, escapeJson(prompt));
    }

    private String buildClaudeBody(String clauseText) {
        String prompt = buildPrompt(clauseText);
        return """
            {
              "model": "%s",
              "max_tokens": 1024,
              "messages": [
                {"role": "user", "content": "%s"}
              ]
            }
            """.formatted(anthropicModel, escapeJson(prompt));
    }

    private String buildPrompt(String clauseText) {
        return """
            请分析以下合同条款，并用JSON格式返回分析结果，格式如下：
            {
              "riskLevel": "HIGH|MEDIUM|LOW|INFO",
              "riskScore": 0-100,
              "category": "责任条款|付款条款|保密条款|知识产权|违约条款|终止条款|赔偿条款|转让条款|不可抗力|管辖法|合规条款|定义条款|其他",
              "explanation": "简要说明风险点",
              "suggestion": "修改建议",
              "suggestedLanguage": "建议修改后的条款文本"
            }

            条款内容：
            %s
            """.formatted(clauseText);
    }

    private String escapeJson(String text) {
        return text.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}
