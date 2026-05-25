package com.contractscan.service.analysis.ai;

import com.contractscan.service.analysis.ai.AiResponseParser.ParsedClause;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("AiResponseParser")
class AiResponseParserTest {

    private AiResponseParser parser;

    @BeforeEach
    void setUp() {
        parser = new AiResponseParser();
    }

    @Nested
    @DisplayName("parse")
    class ParseTests {

        @Test
        @DisplayName("parses DeepSeek format response correctly")
        void shouldParseDeepSeekFormat() {
            String rawResponse = """
                {
                  "choices": [{
                    "message": {
                      "content": "{\\"riskLevel\\":\\"HIGH\\",\\"riskScore\\":85,\\"category\\":\\"违约条款\\",\\"explanation\\":\\"违约赔偿过高\\",\\"suggestion\\":\\"降低赔偿比例\\",\\"suggestedLanguage\\":\\"赔偿金额不超过合同总额的10%\\"}"
                    }
                  }]
                }
                """;

            ParsedClause result = parser.parse(rawResponse, "违约赔偿条款文本", "test-hash-123");

            assertThat(result.riskLevel()).isEqualTo("HIGH");
            assertThat(result.riskScore().doubleValue()).isEqualTo(85.0);
            assertThat(result.category()).isEqualTo("OTHER");
            assertThat(result.explanation()).isEqualTo("违约赔偿过高");
        }

        @Test
        @DisplayName("parses Claude format response correctly")
        void shouldParseClaudeFormat() {
            String rawResponse = """
                {
                  "content": [{
                    "text": "{\\"riskLevel\\":\\"MEDIUM\\",\\"riskScore\\":50,\\"category\\":\\"付款条款\\",\\"explanation\\":\\"付款周期偏长\\"}"
                  }]
                }
                """;

            ParsedClause result = parser.parse(rawResponse, "付款条款文本", "test-hash-456");

            assertThat(result.riskLevel()).isEqualTo("MEDIUM");
            assertThat(result.riskScore().doubleValue()).isEqualTo(50.0);
        }

        @Test
        @DisplayName("falls back to INFO level when JSON is invalid")
        void shouldFallbackOnInvalidJson() {
            String rawResponse = "not valid json at all";

            ParsedClause result = parser.parse(rawResponse, "条款文本", "test-hash");

            assertThat(result.riskLevel()).isEqualTo("INFO");
            assertThat(result.riskScore().doubleValue()).isZero();
            assertThat(result.category()).isEqualTo("其他");
            assertThat(result.explanation()).isEqualTo("AI分析未能解析，请人工审查");
        }

        @Test
        @DisplayName("falls back when JSON content is empty")
        void shouldFallbackOnEmptyContent() {
            String rawResponse = """
                {"choices": [{"message": {"content": ""}}]}""";

            ParsedClause result = parser.parse(rawResponse, "条款文本", "test-hash");

            assertThat(result.riskLevel()).isEqualTo("INFO");
        }

        @Test
        @DisplayName("extracts JSON from within plain text")
        void shouldExtractJsonFromPlainText() {
            String rawResponse = """
                    Here is the analysis:
                    {"riskLevel":"LOW","riskScore":15,"category":"定义条款","explanation":"风险较低"}
                    End of analysis.""";

            ParsedClause result = parser.parse(rawResponse, "定义条款内容", "test-hash");

            assertThat(result.riskLevel()).isEqualTo("LOW");
            assertThat(result.riskScore().doubleValue()).isEqualTo(15.0);
        }
    }
}
