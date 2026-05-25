// =============================================================================
// DOCX Parser — Extract text from DOCX documents.
// =============================================================================

import type { ParseResult } from "@/types/ai";

export async function parseDocx(buffer: Buffer): Promise<ParseResult> {
  const mammoth = await import("mammoth");

  const result = await mammoth.extractRawText({ buffer });

  // Count pages approximately — DOCX doesn't have a page count API,
  // estimate ~3000 characters per page
  const text = result.value ?? "";
  const estimatedPageCount = Math.max(1, Math.ceil(text.length / 3000));

  return {
    text,
    pageCount: estimatedPageCount,
    isScanned: false,
    metadata: {
      warnings: result.messages,
    },
  };
}
