// =============================================================================
// PDF Parser — Extract text from PDF documents.
// =============================================================================

import type { ParseResult } from "@/types/ai";

export async function parsePdf(buffer: Buffer): Promise<ParseResult> {
  const pdfParse = (await import("pdf-parse")).default;

  const data = await pdfParse(buffer);

  const text = data.text ?? "";
  const pageCount = data.numpages ?? 1;

  // Heuristic: scanned PDFs have very little extractable text per page
  const isScanned = text.length / Math.max(pageCount, 1) < 100;

  return {
    text,
    pageCount,
    isScanned,
    metadata: {
      title: data.info?.Title ?? null,
      author: data.info?.Author ?? null,
      creationDate: data.info?.CreationDate ?? null,
    },
  };
}
