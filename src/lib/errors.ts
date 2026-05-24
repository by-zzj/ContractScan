// =============================================================================
// Error Classes — AI Contract Risk Scanner
// =============================================================================

export interface ErrorDetail {
  field?: string;
  message: string;
  code: string;
}

// ---------------------------------------------------------------------------
// Base Application Error
// ---------------------------------------------------------------------------

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ErrorDetail[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: ErrorDetail[],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  toJSON(): { code: string; message: string; details: ErrorDetail[] } {
    return {
      code: this.code,
      message: this.message,
      details: this.details ?? [],
    };
  }
}

// ---------------------------------------------------------------------------
// Error Factories
// ---------------------------------------------------------------------------

export function notFound(resource: string): AppError {
  return new AppError(404, "NOT_FOUND", `${resource}不存在`);
}

export function unauthorized(): AppError {
  return new AppError(401, "UNAUTHORIZED", "请先登录");
}

export function forbidden(): AppError {
  return new AppError(403, "FORBIDDEN", "无权访问");
}

export function quotaExceeded(): AppError {
  return new AppError(429, "QUOTA_EXCEEDED", "本月免费分析次数已用完，请升级套餐或等待下月重置");
}

export function fileTooLarge(maxMB: number): AppError {
  return new AppError(413, "FILE_TOO_LARGE", `文件大小超过${maxMB}MB限制`);
}

export function invalidFileType(): AppError {
  return new AppError(415, "INVALID_FILE_TYPE", "仅支持PDF和DOCX格式");
}

export function validationError(details: ErrorDetail[]): AppError {
  return new AppError(400, "VALIDATION_ERROR", "请求验证失败", details);
}

export function aiServiceError(message?: string): AppError {
  return new AppError(502, "AI_SERVICE_ERROR", message || "AI服务暂不可用，请稍后重试");
}

export function conflict(message: string): AppError {
  return new AppError(409, "CONFLICT", message);
}

export function internalError(): AppError {
  return new AppError(500, "INTERNAL_ERROR", "服务器内部错误，请稍后重试");
}

export function serviceUnavailable(message?: string): AppError {
  return new AppError(503, "SERVICE_UNAVAILABLE", message || "服务暂时不可用，请稍后重试");
}

export function paymentRequired(feature: string): AppError {
  return new AppError(402, "PAYMENT_REQUIRED", `"${feature}"功能需要升级套餐`);
}

// ---------------------------------------------------------------------------
// Type Guard
// ---------------------------------------------------------------------------

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
