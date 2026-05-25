package com.contractscan.service.analysis.ai;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Component
public class ClauseChunker {

    private static final Pattern CLAUSE_SEPARATOR = Pattern.compile(
            "(?:第\\s*[一二三四五六七八九十百千0-9]+\\s*[条节章款]|Article\\s+[0-9]+|Section\\s+[0-9]+|Clause\\s+[0-9]+)",
            Pattern.CASE_INSENSITIVE);

    private static final int MIN_CHUNK_CHARS = 50;
    private static final int MAX_CHUNK_CHARS = 3000;

    public List<String> chunk(String fullText) {
        String[] segments = CLAUSE_SEPARATOR.split(fullText);
        List<String> clauses = new ArrayList<>();

        for (String segment : segments) {
            String trimmed = segment.trim();
            if (trimmed.length() < MIN_CHUNK_CHARS) {
                continue;
            }
            if (trimmed.length() <= MAX_CHUNK_CHARS) {
                clauses.add(trimmed);
            } else {
                clauses.addAll(splitLongClause(trimmed));
            }
        }

        return clauses;
    }

    private List<String> splitLongClause(String text) {
        List<String> result = new ArrayList<>();
        String[] paragraphs = text.split("\n\n|(?<=\\.)\\s+(?=[A-Z])");
        StringBuilder buffer = new StringBuilder();

        for (String para : paragraphs) {
            String trimmed = para.trim();
            if (trimmed.isEmpty()) continue;

            if (trimmed.length() > MAX_CHUNK_CHARS) {
                if (buffer.length() > 0) {
                    result.add(buffer.toString().trim());
                    buffer.setLength(0);
                }
                int start = 0;
                while (start < trimmed.length()) {
                    int end = Math.min(start + MAX_CHUNK_CHARS, trimmed.length());
                    result.add(trimmed.substring(start, end));
                    start = end;
                }
                continue;
            }

            if (buffer.length() + trimmed.length() > MAX_CHUNK_CHARS && buffer.length() > 0) {
                result.add(buffer.toString().trim());
                buffer.setLength(0);
            }
            buffer.append(trimmed).append("\n");
        }

        if (buffer.length() > 0) {
            result.add(buffer.toString().trim());
        }

        return result;
    }
}
