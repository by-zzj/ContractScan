package com.contractscan.common.exception;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("BusinessExceptions")
class BusinessExceptionsTest {

    @Nested
    @DisplayName("factory methods")
    class FactoryMethodTests {

        @Test
        @DisplayName("notFound returns 404")
        void notFoundHas404() {
            AppException ex = BusinessExceptions.notFound("资源");
            assertThat(ex.getStatusCode()).isEqualTo(404);
            assertThat(ex.getCode()).isEqualTo("NOT_FOUND");
            assertThat(ex.getMessage()).contains("资源");
        }

        @Test
        @DisplayName("unauthorized returns 401")
        void unauthorizedHas401() {
            AppException ex = BusinessExceptions.unauthorized();
            assertThat(ex.getStatusCode()).isEqualTo(401);
            assertThat(ex.getCode()).isEqualTo("UNAUTHORIZED");
        }

        @Test
        @DisplayName("forbidden returns 403")
        void forbiddenHas403() {
            AppException ex = BusinessExceptions.forbidden();
            assertThat(ex.getStatusCode()).isEqualTo(403);
            assertThat(ex.getCode()).isEqualTo("FORBIDDEN");
        }

        @Test
        @DisplayName("quotaExceeded returns 429")
        void quotaExceededHas429() {
            AppException ex = BusinessExceptions.quotaExceeded();
            assertThat(ex.getStatusCode()).isEqualTo(429);
            assertThat(ex.getCode()).isEqualTo("QUOTA_EXCEEDED");
        }

        @Test
        @DisplayName("fileTooLarge returns 413")
        void fileTooLargeHas413() {
            AppException ex = BusinessExceptions.fileTooLarge(20);
            assertThat(ex.getStatusCode()).isEqualTo(413);
            assertThat(ex.getMessage()).contains("20");
        }

        @Test
        @DisplayName("invalidFileType returns 415")
        void invalidFileTypeHas415() {
            AppException ex = BusinessExceptions.invalidFileType();
            assertThat(ex.getStatusCode()).isEqualTo(415);
        }

        @Test
        @DisplayName("internalError returns 500")
        void internalErrorHas500() {
            AppException ex = BusinessExceptions.internalError();
            assertThat(ex.getStatusCode()).isEqualTo(500);
            assertThat(ex.getCode()).isEqualTo("INTERNAL_ERROR");
        }

        @Test
        @DisplayName("conflict returns 409")
        void conflictHas409() {
            AppException ex = BusinessExceptions.conflict("重复");
            assertThat(ex.getStatusCode()).isEqualTo(409);
            assertThat(ex.getCode()).isEqualTo("CONFLICT");
            assertThat(ex.getMessage()).isEqualTo("重复");
        }
    }
}
