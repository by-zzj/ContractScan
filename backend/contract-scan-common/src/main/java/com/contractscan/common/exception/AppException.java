package com.contractscan.common.exception;

import java.util.Collections;
import java.util.List;

public class AppException extends RuntimeException {

    private final int statusCode;
    private final String code;
    private final List<ErrorDetail> details;

    public AppException(int statusCode, String code, String message) {
        this(statusCode, code, message, Collections.emptyList());
    }

    public AppException(int statusCode, String code, String message, List<ErrorDetail> details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details != null ? List.copyOf(details) : Collections.emptyList();
    }

    public int getStatusCode() { return statusCode; }
    public String getCode() { return code; }
    public List<ErrorDetail> getDetails() { return details; }

    public record ErrorDetail(String field, String message, String code) {}
}
