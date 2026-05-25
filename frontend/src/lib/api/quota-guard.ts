// =============================================================================
// Quota Guard — Backend-enforced, client-side pass-through.
//
// The Spring Boot backend now enforces quotas via UsageRecordService.checkQuota().
// The backend returns 429 Too Many Requests if the quota is exceeded, so the
// client-side guard is no longer needed. These functions remain as no-op stubs
// for backward compatibility.
// =============================================================================

/** Check if the workspace has remaining quota. Backend-enforced (429 if exceeded). */
export async function checkQuota(_workspaceId: string): Promise<void> {
  // Backend enforces quota at the API level — returns 429 if exceeded.
}

/** Record usage for quota tracking. Backend handles usage recording. */
export async function recordUsage(
  _workspaceId: string,
  _contractId: string,
  _tokensUsed: number,
  _aiModel: string,
  _aiCostCents: number,
): Promise<void> {
  // Backend records usage automatically as part of the analysis pipeline.
}
