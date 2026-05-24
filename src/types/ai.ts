// =============================================================================
// AI Types — AI Contract Risk Scanner
// Types for AI model interaction, clause analysis, and circuit breaker.
// =============================================================================

import type { RiskLevel, ClauseCategory } from "./domain";

// ---------------------------------------------------------------------------
// AI Model Configuration
// ---------------------------------------------------------------------------

export type AiModel = "deepseek-v4-flash" | "claude-haiku-4-5";

export const AI_MODEL_LABELS: Record<AiModel, string> = {
  "deepseek-v4-flash": "DeepSeek V4 Flash",
  "claude-haiku-4-5": "Claude Haiku 4.5",
};

// ---------------------------------------------------------------------------
// Clause Chunking
// ---------------------------------------------------------------------------

export interface ClauseChunk {
  text: string;
  title: string;
  pageNumber: number;
  estimatedTokens: number;
}

// ---------------------------------------------------------------------------
// AI Analysis I/O
// ---------------------------------------------------------------------------

export interface AiAnalysisInput {
  clauseText: string;
  contractName: string;
  language: string;
  model: AiModel;
}

export interface AiAnalysisOutput {
  riskLevel: RiskLevel;
  riskScore: number;
  category: ClauseCategory;
  explanation: string;
  suggestion: string;
  suggestedLanguage?: string | null;
}

// ---------------------------------------------------------------------------
// AI Service Health
// ---------------------------------------------------------------------------

export interface AiServiceHealth {
  healthy: boolean;
  lastError: string | null;
  consecutiveFailures: number;
}

export type CircuitBreakerState = "closed" | "open" | "half-open";

// ---------------------------------------------------------------------------
// Document Parsing
// ---------------------------------------------------------------------------

export interface ParseResult {
  text: string;
  pageCount: number;
  isScanned: boolean;
  metadata: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Summarisation
// ---------------------------------------------------------------------------

export interface ContractSummary {
  overview: string;
  keyFindings: string[];
  overallRiskScore: number;
  recommendedActions: Array<{
    priority: number;
    action: string;
    relatedClauseIndex: number | null;
  }>;
}
