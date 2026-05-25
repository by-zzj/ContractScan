package com.contractscan.common.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;

import java.util.Collections;
import java.util.List;

/** Standard API response envelope. */
public record ApiResponse<T>(
        boolean success,
        T data,
        @JsonInclude(Include.NON_NULL) PaginationMeta meta,
        @JsonInclude(Include.NON_NULL) ErrorBody error
) {
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null, null);
    }

    public static <T> ApiResponse<T> ok(T data, PaginationMeta meta) {
        return new ApiResponse<>(true, data, meta, null);
    }

    public static <T> ApiResponse<List<T>> collection(List<T> data, long total, int page, int pageSize) {
        return new ApiResponse<>(true, data, new PaginationMeta(total, page, pageSize,
                (int) Math.ceil((double) total / pageSize)), null);
    }

    public static <T> ApiResponse<T> error(int status, String code, String message) {
        return new ApiResponse<>(false, null, null, new ErrorBody(code, message, Collections.emptyList()));
    }

    public record PaginationMeta(long total, int page, int pageSize, int totalPages) {}

    public record ErrorBody(String code, String message, List<ErrorDetail> details) {}

    public record ErrorDetail(String field, String message, String code) {}
}
