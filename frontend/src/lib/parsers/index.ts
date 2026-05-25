// =============================================================================
// Parser Factory — Route to the correct parser based on file type.
// =============================================================================

import type { ParseResult } from "@/types/ai";
import { parsePdf } from "./pdf";
import { parseDocx } from "./docx";

export type SupportedFileType = "pdf" | "docx";

export function detectFileType(fileName: string, fileTypeOrMime: string): SupportedFileType {
  // Accept both MIME types and simple file types ("pdf", "docx")
  const normalized = fileTypeOrMime.toLowerCase();
  if (normalized === "application/pdf" || normalized === "pdf" || fileName.toLowerCase().endsWith(".pdf")) {
    return "pdf";
  }
  if (
    normalized === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    normalized === "docx" ||
    fileName.toLowerCase().endsWith(".docx")
  ) {
    return "docx";
  }
  throw new Error(`Unsupported file type: ${fileTypeOrMime}`);
}

export async function parseDocument(
  buffer: Buffer,
  fileType: SupportedFileType,
): Promise<ParseResult> {
  switch (fileType) {
    case "pdf":
      return parsePdf(buffer);
    case "docx":
      return parseDocx(buffer);
  }
}

export { parsePdf, parseDocx };
