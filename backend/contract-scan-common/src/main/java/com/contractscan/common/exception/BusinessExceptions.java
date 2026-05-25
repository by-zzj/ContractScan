package com.contractscan.common.exception;

import com.contractscan.common.exception.AppException.ErrorDetail;

import java.util.List;

/** Factory methods for standard application errors. */
public final class BusinessExceptions {

    private BusinessExceptions() {}

    public static AppException notFound(String resource) {
        return new AppException(404, "NOT_FOUND", resource + "不存在");
    }

    public static AppException unauthorized() {
        return new AppException(401, "UNAUTHORIZED", "请先登录");
    }

    public static AppException forbidden() {
        return new AppException(403, "FORBIDDEN", "无权访问");
    }

    public static AppException quotaExceeded() {
        return new AppException(429, "QUOTA_EXCEEDED",
                "本月免费分析次数已用完，请升级套餐或等待下月重置");
    }

    public static AppException fileTooLarge(int maxMB) {
        return new AppException(413, "FILE_TOO_LARGE", "文件大小超过" + maxMB + "MB限制");
    }

    public static AppException invalidFileType() {
        return new AppException(415, "INVALID_FILE_TYPE", "仅支持PDF和DOCX格式");
    }

    public static AppException validationError(List<ErrorDetail> details) {
        return new AppException(400, "VALIDATION_ERROR", "请求验证失败", details);
    }

    public static AppException conflict(String message) {
        return new AppException(409, "CONFLICT", message);
    }

    public static AppException internalError() {
        return new AppException(500, "INTERNAL_ERROR", "服务器内部错误，请稍后重试");
    }

    public static AppException aiServiceError(String message) {
        String msg = message != null ? message : "AI服务暂不可用，请稍后重试";
        return new AppException(502, "AI_SERVICE_ERROR", msg);
    }

    public static AppException paymentRequired(String feature) {
        return new AppException(402, "PAYMENT_REQUIRED", "\"" + feature + "\"功能需要升级套餐");
    }
}
