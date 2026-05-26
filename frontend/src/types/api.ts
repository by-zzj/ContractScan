// =============================================================================
// API Types — AI Contract Risk Scanner
// Request / response types with Zod validation schemas.
// =============================================================================

import { z } from "zod";

// ---------------------------------------------------------------------------
// Auth Schemas
// ---------------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
  password: z.string().min(8, "密码至少需要8个字符").max(128, "密码不能超过128个字符"),
});

export const registerSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
    password: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(128, "密码不能超过128个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字"),
    confirmPassword: z.string(),
    fullName: z.string().trim().min(1, "请输入姓名").max(100, "姓名不能超过100个字符"),
    language: z.string().length(2).default("zh"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(128, "密码不能超过128个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

// ---------------------------------------------------------------------------
// Contract Schemas
// ---------------------------------------------------------------------------

export const contractListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().optional(),
  riskLevel: z.string().optional(),
  sortBy: z.enum(["createdAt", "fileName", "riskScore", "status"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().max(200).optional(),
});

export const uploadRequestSchema = z.object({
  fileName: z.string().trim().min(1, "文件名为空").max(255, "文件名不能超过255个字符"),
  fileSize: z
    .number()
    .int()
    .positive("文件大小必须大于0")
    .max(20 * 1024 * 1024, "文件大小不能超过20MB"),
  fileType: z.string().refine(
    (val) =>
      val === "application/pdf" ||
      val === "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    { message: "仅支持PDF和DOCX格式" },
  ),
  filePath: z.string().min(1, "文件路径不能为空").max(500),
  workspaceId: z.string().uuid("工作空间ID格式无效"),
});

export const updateClauseSchema = z
  .object({
    userNote: z.string().max(5000, "备注不能超过5000个字符").optional().nullable(),
    isRiskAccepted: z.boolean().optional(),
  })
  .refine((data) => data.userNote !== undefined || data.isRiskAccepted !== undefined, {
    message: "至少需要提供userNote或isRiskAccepted中的一个字段",
  });

// ---------------------------------------------------------------------------
// Response Wrappers
// ---------------------------------------------------------------------------

/**
 * Standard API response envelope — matches backend ApiResponse<T> record.
 * Prefer importing from @/lib/api/client for the authoritative type.
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  error?: ApiError;
}

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Array<{
    field?: string;
    message: string;
    code: string;
  }>;
}

// ---------------------------------------------------------------------------
// Specific Response Types
// ---------------------------------------------------------------------------

export interface RiskDistribution {
  high: number;
  medium: number;
  low: number;
  info: number;
}

export interface AnalysisClauseEntry {
  id: string;
  clauseIndex: number;
  title: string;
  riskLevel: string;
  riskScore: number;
  category: string;
  explanation: string;
  suggestion: string;
  suggestedLanguage: string | null;
  pageNumber: number | null;
  isRiskAccepted: boolean;
  userNote: string | null;
}

export interface AnalysisResponse {
  status: string;
  riskScore: number | null;
  summary: string | null;
  modelUsed: string | null;
  duration: number | null;
  riskDistribution: RiskDistribution;
  clauses: AnalysisClauseEntry[];
}

// ---------------------------------------------------------------------------
// Inferred Types
// ---------------------------------------------------------------------------

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ContractListQuery = z.infer<typeof contractListQuerySchema>;
export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;
export type UpdateClauseInput = z.infer<typeof updateClauseSchema>;
