package com.contractscan.web.advice;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.ApiResponse.ErrorDetail;
import com.contractscan.common.exception.AppException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.validation.BindException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException ex, HttpServletRequest request) {
        log.warn("app_exception method={} uri={} code={} status={}",
                request.getMethod(), request.getRequestURI(), ex.getCode(), ex.getStatusCode());
        ApiResponse<Void> response = ApiResponse.error(ex.getStatusCode(), ex.getCode(), ex.getMessage());
        return ResponseEntity.status(ex.getStatusCode()).body(response);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(
            MethodArgumentNotValidException ex, HttpServletRequest request) {
        List<ErrorDetail> details = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> new ErrorDetail(e.getField(), e.getDefaultMessage(), "INVALID_" + e.getCode()))
                .toList();
        ApiResponse<Void> response = new ApiResponse<>(false, null, null,
                new ApiResponse.ErrorBody("VALIDATION_ERROR", "请求验证失败", details));
        return ResponseEntity.badRequest().body(response);
    }

    @ExceptionHandler(BindException.class)
    public ResponseEntity<ApiResponse<Void>> handleBindException(BindException ex, HttpServletRequest request) {
        List<ErrorDetail> details = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> new ErrorDetail(e.getField(), e.getDefaultMessage(), "INVALID_BINDING"))
                .toList();
        ApiResponse<Void> response = new ApiResponse<>(false, null, null,
                new ApiResponse.ErrorBody("VALIDATION_ERROR", "请求参数绑定失败", details));
        return ResponseEntity.badRequest().body(response);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException ex, HttpServletRequest request) {
        ApiResponse<Void> response = ApiResponse.error(403, "FORBIDDEN", "无权访问");
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
    }

    @ExceptionHandler(AuthorizationDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAuthorizationDenied(
            AuthorizationDeniedException ex, HttpServletRequest request) {
        ApiResponse<Void> response = ApiResponse.error(403, "FORBIDDEN", "无权访问");
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleMessageNotReadable(
            HttpMessageNotReadableException ex, HttpServletRequest request) {
        log.warn("unreadable_request method={} uri={}",
                request.getMethod(), request.getRequestURI());
        ApiResponse<Void> response = ApiResponse.error(400, "BAD_REQUEST", "请求体格式无效");
        return ResponseEntity.badRequest().body(response);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(
            IllegalArgumentException ex, HttpServletRequest request) {
        log.warn("illegal_argument method={} uri={} msg={}",
                request.getMethod(), request.getRequestURI(), ex.getMessage());
        ApiResponse<Void> response = ApiResponse.error(400, "BAD_REQUEST", "请求参数无效");
        return ResponseEntity.badRequest().body(response);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGenericException(
            Exception ex, HttpServletRequest request) {
        log.error("internal_error method={} uri={}", request.getMethod(), request.getRequestURI(), ex);
        ApiResponse<Void> response = ApiResponse.error(500, "INTERNAL_ERROR", "服务器内部错误，请稍后重试");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }
}
