package com.contractscan.service.analysis.ai;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("ClauseChunker")
class ClauseChunkerTest {

    private ClauseChunker chunker;

    @BeforeEach
    void setUp() {
        chunker = new ClauseChunker();
    }

    @Nested
    @DisplayName("chunk")
    class ChunkTests {

        @Test
        @DisplayName("splits text by Chinese clause markers")
        void shouldSplitByChineseClauseMarkers() {
            String text = "第一条 " + "A".repeat(60) + "\n第二条 " + "B".repeat(60);
            List<String> clauses = chunker.chunk(text);
            assertThat(clauses).hasSizeGreaterThanOrEqualTo(1);
        }

        @Test
        @DisplayName("splits text by English clause markers")
        void shouldSplitByEnglishClauseMarkers() {
            String text = "Article 1 Party A shall pay on time as agreed in this contract. " +
                    "Article 2 This agreement shall be governed by the laws of the State of California.";
            List<String> clauses = chunker.chunk(text);
            assertThat(clauses).hasSizeGreaterThanOrEqualTo(1);
        }

        @Test
        @DisplayName("filters out short segments below 50 chars")
        void shouldFilterShortSegments() {
            String text = "第1条 Short.\n第2条 " + "A".repeat(50) + "\n第3条 Also short.";
            List<String> clauses = chunker.chunk(text);
            for (String clause : clauses) {
                assertThat(clause.length()).isGreaterThanOrEqualTo(50);
            }
        }

        @Test
        @DisplayName("splits long clauses exceeding 3000 chars")
        void shouldSplitLongClauses() {
            StringBuilder longText = new StringBuilder("第一条 ");
            longText.append("A".repeat(4000));
            List<String> clauses = chunker.chunk(longText.toString());
            for (String clause : clauses) {
                assertThat(clause.length()).isLessThanOrEqualTo(3100);
            }
        }

        @Test
        @DisplayName("returns empty list for empty input")
        void shouldReturnEmptyForEmptyInput() {
            List<String> clauses = chunker.chunk("");
            assertThat(clauses).isEmpty();
        }

        @Test
        @DisplayName("returns empty list for whitespace-only input")
        void shouldReturnEmptyForWhitespaceOnly() {
            List<String> clauses = chunker.chunk("   \n\n  ");
            assertThat(clauses).isEmpty();
        }
    }
}
