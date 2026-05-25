// =============================================================================
// Analysis Pipeline — Orchestrates the end-to-end contract analysis flow.
// =============================================================================

import { db } from "@/lib/db";
import { contracts, contractClauses, aiAnalysisCache } from "@/lib/db/schema";
import { analyzeWithFallback } from "@/lib/ai/client";
import { CircuitBreaker } from "@/lib/ai/circuit-breaker";
import { parseDocument } from "@/lib/parsers";
import type { SupportedFileType } from "@/lib/parsers";
import { extractPageTexts, matchClausePosition } from "@/lib/parsers/pdf-positions";
import type { PageText } from "@/lib/parsers/pdf-positions";
import { chunkDocument } from "./chunker";
import { hashText } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { eq, inArray } from "drizzle-orm";
import { sendEmail, buildAnalysisCompleteEmail } from "@/lib/email";
import { recordUsage } from "@/lib/api/quota-guard";
import { writeAuditLog } from "@/lib/audit";
import { logger } from "@/lib/logger";
import type { ParseResult } from "@/types/ai";
import type { RiskLevel } from "@/types/domain";

const circuitBreaker = new CircuitBreaker();

export interface AnalysisProgress {
  contractId: string;
  status: string;
  totalChunks: number;
  completedChunks: number;
}

type ProgressCallback = (progress: AnalysisProgress) => void;

// ---------------------------------------------------------------------------
// riskScore / riskLevel mapping validation
// ---------------------------------------------------------------------------

const RISK_SCORE_BANDS: Record<RiskLevel, { min: number; max: number; defaultScore: number }> = {
  high: { min: 67, max: 100, defaultScore: 80 },
  medium: { min: 34, max: 66, defaultScore: 50 },
  low: { min: 0, max: 33, defaultScore: 20 },
  info: { min: 0, max: 0, defaultScore: 0 },
};

function validateAndCorrectRisk(
  riskLevel: string,
  riskScore: number,
): { riskLevel: RiskLevel; riskScore: number; corrected: boolean } {
  const validLevels: RiskLevel[] = ["high", "medium", "low", "info"];
  let level: RiskLevel = validLevels.includes(riskLevel as RiskLevel)
    ? (riskLevel as RiskLevel)
    : "info";

  // info should have score 0
  if (level === "info") {
    return { riskLevel: "info", riskScore: 0, corrected: riskScore !== 0 };
  }

  const band = RISK_SCORE_BANDS[level];
  if (riskScore < band.min || riskScore > band.max) {
    logger.warn("riskScore out of band for level", {
      originalLevel: level,
      originalScore: riskScore,
      correctedScore: band.defaultScore,
    });
    return { riskLevel: level, riskScore: band.defaultScore, corrected: true };
  }

  return { riskLevel: level, riskScore, corrected: false };
}

export async function runAnalysisPipeline(
  contractId: string,
  onProgress?: ProgressCallback,
): Promise<void> {
  // 1. Load contract
  const [contract] = await db
    .select()
    .from(contracts)
    .where(eq(contracts.id, contractId))
    .limit(1);

  if (!contract) throw new Error(`Contract ${contractId} not found`);

  // 2. Update status to analyzing
  await db
    .update(contracts)
    .set({ status: "analyzing" })
    .where(eq(contracts.id, contractId));

  try {
    // 3. Download file from Supabase Storage
    const supabase = createAdminClient();
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("contracts")
      .download(contract.filePath);

    if (downloadError || !fileData) {
      throw new Error(`Failed to download contract file: ${downloadError?.message}`);
    }

    const buffer = Buffer.from(await fileData.arrayBuffer());
    const fileType = contract.fileType as SupportedFileType;
    const parseResult: ParseResult = await parseDocument(buffer, fileType);

    // 3b. Extract PDF text positions for bounding-box location
    let pageTexts: PageText[] | null = null;
    try {
      if (fileType === "pdf") {
        const result = await extractPageTexts(buffer);
        pageTexts = result.pageTexts;
      }
    } catch (err) {
      logger.warn("Failed to extract PDF positions, continuing without position data", err);
    }

    // 4. Chunk document into clauses
    const chunks = chunkDocument(parseResult.text, parseResult.pageCount);

    if (chunks.length === 0) {
      throw new Error("No analyzable clauses found in document");
    }

    // 5. Compute hashes and batch-query cache
    const hashes = await Promise.all(chunks.map((c) => hashText(c.text)));

    const cacheEntries = hashes.length > 0
      ? await db.select().from(aiAnalysisCache).where(inArray(aiAnalysisCache.clauseHash, hashes))
      : [];

    const cacheByHash = new Map(cacheEntries.map((e) => [e.clauseHash, e]));

    const cacheHitsToUpdate: Array<{ id: string; hitCount: number }> = [];

    let highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;
    let totalScore = 0;

    const clausesToInsert: Array<typeof contractClauses.$inferInsert> = [];
    const newCacheEntries: Array<typeof aiAnalysisCache.$inferInsert> = [];

    // Shared occurrence map so identical clause texts get different positions
    const occurrenceMap = new Map<string, number>();

    let correctedCount = 0;

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const contentHash = hashes[i];

      onProgress?.({
        contractId,
        status: "analyzing",
        totalChunks: chunks.length,
        completedChunks: i,
      });

      const cached = cacheByHash.get(contentHash);

      let analysisResult;
      let modelUsed: string;

      if (cached) {
        analysisResult = {
          riskLevel: cached.riskLevel,
          riskScore: Number(cached.riskScore),
          category: cached.category,
          explanation: cached.explanation,
          suggestion: cached.suggestion,
          suggestedLanguage: cached.suggestedLanguage ?? null,
        };
        modelUsed = cached.aiModel;

        cacheHitsToUpdate.push({ id: cached.id, hitCount: cached.hitCount + 1 });
      } else {
        const { result, modelUsed: model } = await circuitBreaker.call(() =>
          analyzeWithFallback({
            clauseText: chunk.text,
            contractName: contract.fileName,
            language: "zh",
            model: "deepseek-v4-flash",
          }),
        );

        analysisResult = result;
        modelUsed = model;

        newCacheEntries.push({
          clauseHash: contentHash,
          riskLevel: result.riskLevel,
          riskScore: String(result.riskScore),
          category: result.category,
          explanation: result.explanation,
          suggestion: result.suggestion,
          suggestedLanguage: result.suggestedLanguage,
          aiModel: modelUsed,
        });
      }

      // Validate riskScore/riskLevel consistency; auto-correct mismatches
      const validated = validateAndCorrectRisk(
        analysisResult.riskLevel,
        analysisResult.riskScore,
      );
      if (validated.corrected) correctedCount++;

      let pageNumber: number | null = chunk.pageNumber ?? null;
      let positionData: Record<string, unknown> | null = null;

      if (pageTexts) {
        const position = await matchClausePosition(chunk.text, pageTexts, occurrenceMap);
        if (position) {
          pageNumber = position.pageNumber;
          positionData = position.boundingBoxes as unknown as Record<string, unknown>;
        }
      }

      clausesToInsert.push({
        contractId,
        clauseText: chunk.text,
        clauseHash: contentHash,
        riskLevel: validated.riskLevel,
        riskScore: String(validated.riskScore),
        category: analysisResult.category,
        explanation: analysisResult.explanation,
        suggestion: analysisResult.suggestion,
        suggestedLanguage: analysisResult.suggestedLanguage,
        pageNumber,
        positionData,
      });

      if (validated.riskLevel === "high") highCount++;
      else if (validated.riskLevel === "medium") mediumCount++;
      else lowCount++;

      totalScore += validated.riskScore;
    }

    if (correctedCount > 0) {
      logger.warn("Risk score corrections applied", {
        contractId,
        correctedCount,
        totalChunks: chunks.length,
      });
    }

    // Detect extreme distributions
    const totalGraded = highCount + mediumCount + lowCount;
    if (totalGraded > 0) {
      if (highCount / totalGraded > 0.8) {
        logger.warn("Abnormally high proportion of high-risk clauses", {
          contractId,
          highRatio: highCount / totalGraded,
        });
      }
      if (lowCount / totalGraded > 0.9) {
        logger.warn("Possibly missing risk clauses — >90% low risk", {
          contractId,
          lowRatio: lowCount / totalGraded,
        });
      }
    }

    // Batch-write cache hits, new cache entries, and clauses
    for (const { id, hitCount } of cacheHitsToUpdate) {
      await db.update(aiAnalysisCache).set({ hitCount }).where(eq(aiAnalysisCache.id, id));
    }

    if (newCacheEntries.length > 0) {
      await db.insert(aiAnalysisCache).values(newCacheEntries).onConflictDoNothing();
    }

    if (clausesToInsert.length > 0) {
      await db.insert(contractClauses).values(clausesToInsert).onConflictDoNothing();
    }

    // 6. Update contract with results
    const overallRiskScore = chunks.length > 0
      ? Math.round((totalScore / chunks.length) * 100) / 100
      : null;

    await db
      .update(contracts)
      .set({
        status: "completed",
        overallRiskScore: overallRiskScore ? String(overallRiskScore) : null,
        highRiskCount: highCount,
        mediumRiskCount: mediumCount,
        lowRiskCount: lowCount,
      })
      .where(eq(contracts.id, contractId));

    // Record usage for quota tracking (~2K tokens per chunk: prompt + completion)
    try {
      const estimatedTokens = chunks.length * 2000;
      const estimatedCostCents = Math.ceil(estimatedTokens / 1000) * 0.014;
      await recordUsage(
        contract.workspaceId,
        contractId,
        estimatedTokens,
        "deepseek-v4-flash",
        estimatedCostCents,
      );
    } catch (err) {
      logger.error("Failed to record usage", err);
    }

    writeAuditLog({
      workspaceId: contract.workspaceId,
      actorId: contract.uploadedBy,
      action: "contract.complete",
      resourceType: "contract",
      resourceId: contractId,
      metadata: { contractName: contract.fileName, highCount, mediumCount, lowCount },
    });

    // Send completion notification email to uploader
    try {
      const supabaseAdmin = createAdminClient();
      const { data: { user: uploader } } = await supabaseAdmin.auth.admin.getUserById(
        contract.uploadedBy,
      );

      if (uploader?.email) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const { subject, html } = buildAnalysisCompleteEmail({
          contractName: contract.fileName,
          highRiskCount: highCount,
          mediumRiskCount: mediumCount,
          lowRiskCount: lowCount,
          contractUrl: `${appUrl}/contracts/${contractId}`,
        });

        await sendEmail({ to: uploader.email, subject, html });
      }
    } catch (err) {
      logger.error("Failed to send analysis complete notification", err);
    }

    onProgress?.({
      contractId,
      status: "completed",
      totalChunks: chunks.length,
      completedChunks: chunks.length,
    });
  } catch (error) {
    // Mark as failed
    await db
      .update(contracts)
      .set({ status: "failed" })
      .where(eq(contracts.id, contractId));

    throw error;
  }
}
