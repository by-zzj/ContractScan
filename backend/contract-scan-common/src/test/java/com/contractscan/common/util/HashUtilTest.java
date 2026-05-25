package com.contractscan.common.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("HashUtil")
class HashUtilTest {

    @Nested
    @DisplayName("sha256")
    class Sha256Tests {

        @Test
        @DisplayName("returns 64-char hex string")
        void shouldReturnHexString() {
            String hash = HashUtil.sha256("hello world");
            assertThat(hash).hasSize(64);
            assertThat(hash).matches("[0-9a-f]{64}");
        }

        @Test
        @DisplayName("same input produces same hash")
        void shouldBeDeterministic() {
            String hash1 = HashUtil.sha256("test input");
            String hash2 = HashUtil.sha256("test input");
            assertThat(hash1).isEqualTo(hash2);
        }

        @Test
        @DisplayName("different inputs produce different hashes")
        void shouldDifferForDifferentInputs() {
            String hash1 = HashUtil.sha256("input A");
            String hash2 = HashUtil.sha256("input B");
            assertThat(hash1).isNotEqualTo(hash2);
        }

        @Test
        @DisplayName("empty string produces valid hash")
        void shouldHashEmptyString() {
            String hash = HashUtil.sha256("");
            assertThat(hash).hasSize(64);
        }

        @Test
        @DisplayName("Chinese characters produce valid hash")
        void shouldHashChineseText() {
            String hash = HashUtil.sha256("合同条款：甲方应按时付款");
            assertThat(hash).hasSize(64);
            assertThat(hash).matches("[0-9a-f]{64}");
        }
    }
}
