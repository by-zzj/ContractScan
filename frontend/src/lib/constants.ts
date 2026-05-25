// =============================================================================
// Constants — AI Contract Risk Scanner
// =============================================================================

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------

export const APP_NAME = "ContractScan AI" as const;

// ---------------------------------------------------------------------------
// File Upload Limits
// ---------------------------------------------------------------------------

export const MAX_FILE_SIZE = 20 * 1024 * 1024;
export const MAX_FILE_SIZE_MB = 20;
export const BATCH_MAX_FILES = 5;

export const ALLOWED_MIME_TYPES: readonly string[] = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ALLOWED_EXTENSIONS: readonly string[] = [".pdf", ".docx"] as const;

// ---------------------------------------------------------------------------
// Tier Limits
// ---------------------------------------------------------------------------

export const FREE_TIER_MONTHLY_LIMIT = 3;

// ---------------------------------------------------------------------------
// AI Service Configuration
// ---------------------------------------------------------------------------

export const AI_CONCURRENCY_LIMIT = 3;
export const AI_TIMEOUT_MS = 30_000;
export const ANALYSIS_POLL_INTERVAL_MS = 3_000;

// ---------------------------------------------------------------------------
// AI Caching
// ---------------------------------------------------------------------------

export const AI_CACHE_TTL_DAYS = 7;
export const AI_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Signed URLs
// ---------------------------------------------------------------------------

export const SIGNED_URL_EXPIRY_SECONDS = 300;

// ---------------------------------------------------------------------------
// Clause Validation
// ---------------------------------------------------------------------------

export const MAX_CLAUSE_CHARS = 3_000;
export const MIN_CLAUSE_CHARS = 50;

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_MAX = 100;

// ---------------------------------------------------------------------------
// Magic Bytes for File Validation
// ---------------------------------------------------------------------------

export const MAGIC_BYTES = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  docx: [0x50, 0x4b, 0x03, 0x04],
} as const;

// ---------------------------------------------------------------------------
// Risk Colors
// ---------------------------------------------------------------------------

export const RISK_COLORS = {
  high: { bg: "#FEF2F2", border: "#FECACA", text: "#991B1B", dot: "#DC2626" },
  medium: { bg: "#FFFBEB", border: "#FDE68A", text: "#92400E", dot: "#D97706" },
  low: { bg: "#ECFDF5", border: "#A7F3D0", text: "#065F46", dot: "#059669" },
  info: { bg: "#EFF6FF", border: "#BFDBFE", text: "#1E40AF", dot: "#2563EB" },
} as const;

// ---------------------------------------------------------------------------
// Status Labels
// ---------------------------------------------------------------------------

export const CONTRACT_STATUS_LABELS: Record<string, string> = {
  uploading: "上传中",
  pending: "待分析",
  analyzing: "分析中",
  completed: "已完成",
  failed: "分析失败",
};

export const RISK_LEVEL_LABELS: Record<string, string> = {
  high: "高风险",
  medium: "中风险",
  low: "低风险",
  info: "提示",
};

// ---------------------------------------------------------------------------
// Clause Category Labels
// ---------------------------------------------------------------------------

export const CLAUSE_CATEGORY_LABELS: Record<string, string> = {
  indemnification: "赔偿条款",
  limitation_of_liability: "责任限制",
  termination: "终止条款",
  confidentiality: "保密条款",
  payment_terms: "付款条款",
  intellectual_property: "知识产权",
  non_compete: "竞业限制",
  governing_law: "管辖法律",
  force_majeure: "不可抗力",
  data_privacy: "数据隐私",
  warranty: "保证条款",
  dispute_resolution: "争议解决",
  other: "其他",
};

// ---------------------------------------------------------------------------
// Retry Configuration
// ---------------------------------------------------------------------------

export const MAX_ANALYSIS_RETRIES = 2;
export const RETRY_BASE_DELAY_MS = 2_000;

// ---------------------------------------------------------------------------
// Circuit Breaker
// ---------------------------------------------------------------------------

export const CIRCUIT_BREAKER_THRESHOLD = 5;
export const CIRCUIT_BREAKER_RESET_MS = 60_000;

// ---------------------------------------------------------------------------
// PDF Highlight Opacity Presets
// ---------------------------------------------------------------------------

export const PDF_HIGHLIGHT_OPACITY = {
  high: { fill: 0.22, stroke: 0.45 },
  medium: { fill: 0.22, stroke: 0.45 },
  low: { fill: 0.18, stroke: 0.4 },
  info: { fill: 0.18, stroke: 0.4 },
  hoverBoost: 0.1,
  activeBoost: 0.15,
  activeStrokeWidth: 2,
} as const;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const PASSWORD_HASH_ROUNDS = 12;
