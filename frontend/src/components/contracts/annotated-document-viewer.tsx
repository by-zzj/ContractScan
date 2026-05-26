"use client";

import { useState, useCallback, useRef } from "react";
import { DocumentViewer } from "./document-viewer";
import { AnnotationToolbar } from "./annotation-toolbar";
import { AnnotationLayer } from "./annotation-layer";
import type { AnnotationTool } from "./annotation-toolbar";
import type { HighlightRegion } from "./pdf-highlight-layer";
import { useAnnotations, type UserAnnotation } from "@/hooks/use-annotations";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AnnotatedDocumentViewerProps {
  fileUrl: string | null;
  fileType: "pdf" | "docx";
  highlightsByPage: Map<number, HighlightRegion[]>;
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  scrollToPage: number | null;
  workspaceId: string | null;
  contractId: string;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
  onPageChanged?: (pageNumber: number) => void;
}

// ---------------------------------------------------------------------------
// AnnotatedDocumentViewer
// ---------------------------------------------------------------------------

export function AnnotatedDocumentViewer({
  fileUrl,
  fileType,
  highlightsByPage,
  activeClauseId,
  hoveredClauseId,
  scrollToPage,
  workspaceId,
  contractId,
  onHighlightClick,
  onHighlightHover,
  onPageChanged,
}: AnnotatedDocumentViewerProps) {
  // Annotation tool state
  const [activeTool, setActiveTool] = useState<AnnotationTool | null>(null);
  const [activeColor, setActiveColor] = useState("#FFE082");
  const [exporting, setExporting] = useState(false);
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1);

  const viewerRef = useRef<HTMLDivElement>(null);

  // User annotations from API
  const { annotations, createAnnotation, deleteAnnotation } = useAnnotations(
    workspaceId,
    contractId,
  );

  // Handle page change from PDF viewer
  const handlePageChanged = useCallback(
    (pageNumber: number) => {
      setCurrentPage(pageNumber);
      onPageChanged?.(pageNumber);
    },
    [onPageChanged],
  );

  // Handle creating a new annotation from drag-select
  const handleAnnotationCreate = useCallback(
    (rect: { page: number; x: number; y: number; width: number; height: number }) => {
      if (!activeTool) return;

      createAnnotation({
        annotationType: activeTool,
        color: activeColor,
        position: {
          page: rect.page,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
        },
        content: "",
        riskInfo: {},
      }).then((result) => {
        if (result) {
          toast.success("标注已添加");
        } else {
          toast.error("标注添加失败");
        }
      });
    },
    [activeTool, activeColor, createAnnotation],
  );

  // Handle annotation click → show popover
  const handleAnnotationClick = useCallback(
    (id: string, _event: React.MouseEvent) => {
      setActiveAnnotationId((prev) => (prev === id ? null : id));
    },
    [],
  );

  // Handle annotation delete
  const handleAnnotationDelete = useCallback(
    (id: string) => {
      deleteAnnotation(id).then((ok) => {
        if (ok) {
          toast.success("标注已删除");
          setActiveAnnotationId(null);
        } else {
          toast.error("删除失败");
        }
      });
    },
    [deleteAnnotation],
  );

  // Export PDF with annotations
  const handleExportPdf = useCallback(() => {
    setExporting(true);
    // TODO: Call backend endpoint that burns annotations into PDF using pdf-lib
    toast.info("PDF 导出功能将在后端支持后完整实现");
    setTimeout(() => setExporting(false), 1000);
  }, []);

  // Clear all annotations
  const handleClearAll = useCallback(() => {
    if (annotations.length === 0) return;
    if (!confirm(`确定要清除全部 ${annotations.length} 个标注吗？此操作不可撤销。`)) return;

    let count = 0;
    const total = annotations.length;
    for (const ann of annotations) {
      deleteAnnotation(ann.id).then((ok) => {
        if (ok) count++;
        if (count >= total) {
          toast.success(`已清除 ${count} 个标注`);
        }
      });
    }
  }, [annotations, deleteAnnotation]);

  return (
    <div className="flex flex-col h-full gap-2">
      {/* Toolbar */}
      <div className="shrink-0 flex items-center justify-between px-1">
        <AnnotationToolbar
          activeTool={activeTool}
          activeColor={activeColor}
          onToolSelect={setActiveTool}
          onToolDeselect={() => setActiveTool(null)}
          onColorChange={setActiveColor}
          onExportPdf={handleExportPdf}
          onClearAll={handleClearAll}
          annotationCount={annotations.length}
          exporting={exporting}
        />
        <span className="text-xs text-gray-400">
          {annotations.length} 个标注
        </span>
      </div>

      {/* Document viewer with annotation layer */}
      <div ref={viewerRef} className="flex-1 relative overflow-auto rounded-lg border border-gray-200 bg-gray-100">
        <DocumentViewer
          fileUrl={fileUrl}
          fileType={fileType}
          highlightsByPage={highlightsByPage}
          activeClauseId={activeClauseId}
          hoveredClauseId={hoveredClauseId}
          onHighlightClick={onHighlightClick}
          onHighlightHover={onHighlightHover}
          scrollToPage={scrollToPage}
          onPageChanged={handlePageChanged}
        />

        {/* User annotation layer (only PDF for now) */}
        {fileType === "pdf" && activeTool && (
          <AnnotationLayer
            annotations={annotations}
            scale={scale}
            pageNumber={currentPage}
            pageWidth={612}
            pageHeight={792}
            activeAnnotationId={activeAnnotationId}
            onAnnotationClick={handleAnnotationClick}
            onAnnotationCreate={handleAnnotationCreate}
          />
        )}
      </div>
    </div>
  );
}
