// =============================================================================
// Analysis Pipeline — Thin wrapper that delegates to the Spring Boot backend.
// All heavy lifting (file download, AI analysis, caching, clause extraction,
// email notifications, audit logging, usage recording) is now handled by the
// backend POST /api/workspaces/{workspaceId}/contracts/{contractId}/analysis.
// =============================================================================

import { logger } from "@/lib/logger";

export interface AnalysisProgress {
  contractId: string;
  status: string;
  totalChunks: number;
  completedChunks: number;
}

type ProgressCallback = (progress: AnalysisProgress) => void;

/**
 * Trigger contract analysis on the backend.
 * The backend handles everything: file parsing, AI analysis, caching,
 * clause storage, email notifications, usage recording, and audit logging.
 */
export async function runAnalysisPipeline(
  workspaceId: string,
  contractId: string,
  onProgress?: ProgressCallback,
): Promise<void> {
  onProgress?.({
    contractId,
    status: "analyzing",
    totalChunks: 1,
    completedChunks: 0,
  });

  try {
    const response = await fetch(
      `/api/workspaces/${workspaceId}/contracts/${contractId}/analysis`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      },
    );

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const message =
        body?.error?.message || body?.message || "Analysis request failed";
      throw new Error(message);
    }

    onProgress?.({
      contractId,
      status: "completed",
      totalChunks: 1,
      completedChunks: 1,
    });
  } catch (error) {
    logger.error(`Analysis pipeline failed for contract ${contractId}`, error);
    throw error;
  }
}
