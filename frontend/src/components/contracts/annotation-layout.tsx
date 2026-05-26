"use client";

import { useCallback, useRef } from "react";
import { PdfViewer } from "./pdf-viewer";
import type { HighlightRegion } from "./pdf-highlight-layer";
import { ClauseCard } from "./clause-card";
import { EmptyState } from "@/components/shared/empty-state";
import { FileText } from "lucide-react";
import type { ContractClause } from "@/types/domain";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AnnotationLayoutProps {
  fileUrl: string | null;
  clauses: ContractClause[];
  workspaceId: string;
  activeClauseId: string | null;
  highlightedClauseId: string | null;
  scrollToPage: number | null;
  onClauseSelect: (clauseId: string) => void;
  onClauseUpdate: (clause: ContractClause) => void;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
  onPageChanged?: (pageNumber: number) => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildHighlightsByPage(
  clauses: ContractClause[],
): { highlightsByPage: Map<number, HighlightRegion[]>; hasAnyPositionData: boolean } {
  const highlightsByPage = new Map<number, HighlightRegion[]>();
  let hasAnyPositionData = false;

  for (const clause of clauses) {
    if (clause.pageNumber === null) continue;

    const raw = clause.positionData;
    if (!Array.isArray(raw) || raw.length === 0) continue;

    hasAnyPositionData = true;

    const boxes = raw as Array<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>;

    const existing = highlightsByPage.get(clause.pageNumber);
    if (existing) {
      existing.push({
        clauseId: clause.id,
        riskLevel: clause.riskLevel,
        boundingBoxes: boxes,
      });
    } else {
      highlightsByPage.set(clause.pageNumber, [
        {
          clauseId: clause.id,
          riskLevel: clause.riskLevel,
          boundingBoxes: boxes,
        },
      ]);
    }
  }

  return { highlightsByPage, hasAnyPositionData };
}

// ---------------------------------------------------------------------------
// AnnotationLayout
// ---------------------------------------------------------------------------

export function AnnotationLayout({
  fileUrl,
  clauses,
  workspaceId,
  activeClauseId,
  highlightedClauseId,
  scrollToPage,
  onClauseSelect,
  onClauseUpdate,
  onHighlightClick,
  onHighlightHover,
  onPageChanged,
}: AnnotationLayoutProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const contractId = clauses[0]?.contractId ?? "";

  const { highlightsByPage, hasAnyPositionData } =
    buildHighlightsByPage(clauses);

  // Bidirectional linking: scroll clause list to the matching card when a
  // PDF highlight is clicked.
  const handleHighlightClick = useCallback(
    (clauseId: string) => {
      onHighlightClick(clauseId);
      const cardEl = listRef.current?.querySelector(
        `[data-clause-id="${clauseId}"]`,
      );
      cardEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    },
    [onHighlightClick],
  );

  return (
    <div className="flex flex-col lg:flex-row gap-0 h-[calc(100vh-18rem)] rounded-lg overflow-hidden border border-gray-200">
      {/* ---- Left panel: PDF ---- */}
      <div className="flex-1 lg:w-[55%] bg-gray-100 overflow-hidden">
        {!hasAnyPositionData && clauses.length > 0 && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-700">
            部分条款缺少位置标注数据，标注可能不完整
          </div>
        )}

        <PdfViewer
          fileUrl={fileUrl}
          highlightsByPage={highlightsByPage}
          activeClauseId={activeClauseId}
          hoveredClauseId={highlightedClauseId}
          onHighlightClick={handleHighlightClick}
          onHighlightHover={onHighlightHover}
          scrollToPage={scrollToPage}
          onPageChanged={onPageChanged}
        />
      </div>

      {/* ---- Right panel: clause list ---- */}
      <div
        ref={listRef}
        className="flex-1 lg:w-[45%] overflow-y-auto bg-white p-4 max-h-[50vh] lg:max-h-none"
      >
        <h2 className="text-lg font-semibold text-gray-900 mb-3">
          条款分析结果（{clauses.length} 条）
        </h2>

        {clauses.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="暂无条款分析"
            description="上传合同后将自动进行条款风险分析"
          />
        ) : (
          <div className="space-y-3">
            {clauses.map((clause) => (
              <div key={clause.id} data-clause-id={clause.id}>
                <ClauseCard
                  clause={clause}
                  contractId={contractId}
                  workspaceId={workspaceId}
                  isActive={clause.id === activeClauseId}
                  isHighlighted={clause.id === highlightedClauseId}
                  onClick={() => onClauseSelect(clause.id)}
                  onUpdate={onClauseUpdate}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
