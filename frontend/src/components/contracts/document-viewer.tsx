"use client";

import { PdfViewer } from "./pdf-viewer";
import { DocxViewer } from "./docx-viewer";
import type { HighlightRegion } from "./pdf-highlight-layer";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DocumentViewerProps {
  fileUrl: string | null;
  fileType: "pdf" | "docx";
  highlightsByPage: Map<number, HighlightRegion[]>;
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
  scrollToPage: number | null;
  onPageChanged?: (pageNumber: number) => void;
}

// ---------------------------------------------------------------------------
// DocumentViewer — unified PDF/DOCX viewer
// ---------------------------------------------------------------------------

export function DocumentViewer({
  fileUrl,
  fileType,
  highlightsByPage,
  activeClauseId,
  hoveredClauseId,
  onHighlightClick,
  onHighlightHover,
  scrollToPage,
  onPageChanged,
}: DocumentViewerProps) {
  // Flatten highlights for DOCX (no page separation)
  const allHighlights: HighlightRegion[] = [];
  for (const regions of highlightsByPage.values()) {
    allHighlights.push(...regions);
  }

  if (fileType === "docx") {
    return (
      <DocxViewer
        fileUrl={fileUrl}
        highlights={allHighlights}
        activeClauseId={activeClauseId}
        hoveredClauseId={hoveredClauseId}
        onHighlightClick={onHighlightClick}
        onHighlightHover={onHighlightHover}
      />
    );
  }

  return (
    <PdfViewer
      fileUrl={fileUrl}
      highlightsByPage={highlightsByPage}
      activeClauseId={activeClauseId}
      hoveredClauseId={hoveredClauseId}
      onHighlightClick={onHighlightClick}
      onHighlightHover={onHighlightHover}
      scrollToPage={scrollToPage}
      onPageChanged={onPageChanged}
    />
  );
}
