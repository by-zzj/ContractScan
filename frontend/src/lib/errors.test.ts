import { describe, it, expect } from "vitest";
import {
  AppError,
  notFound,
  unauthorized,
  forbidden,
  quotaExceeded,
  fileTooLarge,
  invalidFileType,
  validationError,
  aiServiceError,
  conflict,
  internalError,
  serviceUnavailable,
  paymentRequired,
  isAppError,
} from "@/lib/errors";

describe("AppError", () => {
  it("creates an AppError with correct properties", () => {
    const err = new AppError(422, "CUSTOM", "自定义错误");
    expect(err.statusCode).toBe(422);
    expect(err.code).toBe("CUSTOM");
    expect(err.message).toBe("自定义错误");
    expect(isAppError(err)).toBe(true);
  });

  it("serializes to JSON with details", () => {
    const err = validationError([
      { field: "email", message: "无效邮箱", code: "invalid_email" },
    ]);
    const json = err.toJSON();
    expect(json.code).toBe("VALIDATION_ERROR");
    expect(json.details).toHaveLength(1);
    expect(json.details[0].field).toBe("email");
  });

  it("isAppError returns false for plain Error", () => {
    expect(isAppError(new Error("plain"))).toBe(false);
  });

  it("isAppError returns false for non-Error", () => {
    expect(isAppError("string")).toBe(false);
    expect(isAppError(null)).toBe(false);
    expect(isAppError({})).toBe(false);
  });
});

describe("Error Factories", () => {
  it("notFound creates correct error", () => {
    const err = notFound("合同");
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("NOT_FOUND");
    expect(err.message).toContain("合同");
    expect(err.message).toContain("不存在");
  });

  it("unauthorized creates correct error", () => {
    const err = unauthorized();
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("UNAUTHORIZED");
  });

  it("forbidden creates correct error", () => {
    const err = forbidden();
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe("FORBIDDEN");
  });

  it("quotaExceeded creates correct error", () => {
    const err = quotaExceeded();
    expect(err.statusCode).toBe(429);
    expect(err.code).toBe("QUOTA_EXCEEDED");
  });

  it("fileTooLarge creates correct error", () => {
    const err = fileTooLarge(20);
    expect(err.statusCode).toBe(413);
    expect(err.message).toContain("20MB");
  });

  it("invalidFileType creates correct error", () => {
    const err = invalidFileType();
    expect(err.statusCode).toBe(415);
  });

  it("validationError includes details", () => {
    const err = validationError([{ field: "name", message: "必填", code: "required" }]);
    expect(err.statusCode).toBe(400);
    expect(err.details).toHaveLength(1);
  });

  it("aiServiceError creates correct error", () => {
    const err = aiServiceError("DeepSeek 超时");
    expect(err.statusCode).toBe(502);
    expect(err.message).toContain("DeepSeek");
  });

  it("conflict creates correct error", () => {
    const err = conflict("合同已存在");
    expect(err.statusCode).toBe(409);
    expect(err.message).toBe("合同已存在");
  });

  it("internalError creates correct error", () => {
    const err = internalError();
    expect(err.statusCode).toBe(500);
  });

  it("serviceUnavailable creates correct error", () => {
    const err = serviceUnavailable();
    expect(err.statusCode).toBe(503);
  });

  it("paymentRequired creates correct error", () => {
    const err = paymentRequired("批量分析");
    expect(err.statusCode).toBe(402);
    expect(err.message).toContain("批量分析");
  });
});
