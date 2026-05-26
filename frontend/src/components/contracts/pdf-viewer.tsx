"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { FileText } from "lucide-react";
import { PdfHighlightLayer } from "./pdf-highlight-layer";
import type { HighlightRegion } from "./pdf-highlight-layer";

// ---------------------------------------------------------------------------
// PDF.js worker — set once at module level to avoid races.
// Uses local copy to avoid CSP blocking external CDN scripts.
// ---------------------------------------------------------------------------
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PdfViewerProps {
  fileUrl: string | null;
  highlightsByPage: Map<number, HighlightRegion[]>;
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
  scrollToPage: number | null;
  onPageChanged?: (pageNumber: number) => void;
}

// ---------------------------------------------------------------------------
// Sub-components (private)
// ---------------------------------------------------------------------------

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <Skeleton className="h-96 w-full" />
      <Skeleton className="h-96 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="relative w-full bg-white">
      <div className="relative w-full" style={{ paddingTop: "129.4%" }}>
        <Skeleton className="absolute inset-0 h-full w-full" />
      </div>
    </div>
  );
}

function PageError({ pageNumber }: { pageNumber: number }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-8 text-sm text-red-700">
      第 {pageNumber} 页加载失败
    </div>
  );
}

// ---------------------------------------------------------------------------
// PdfViewer
// ---------------------------------------------------------------------------

export function PdfViewer({
  fileUrl,
  highlightsByPage,
  activeClauseId,
  hoveredClauseId,
  onHighlightClick,
  onHighlightHover,
  scrollToPage,
  onPageChanged,
}: PdfViewerProps) {
  // --- State ---
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageDimensions, setPageDimensions] = useState<
    Map<number, { width: number; height: number }>
  >(new Map());
  const [containerWidth, setContainerWidth] = useState<number>(600);
  const [retryKey, setRetryKey] = useState(0);

  // --- Refs ---
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const onPageChangedRef = useRef(onPageChanged);
  useEffect(() => {
    onPageChangedRef.current = onPageChanged;
  }, [onPageChanged]);

  // -------------------------------------------------------------------
  // ResizeObserver — measure container width
  // -------------------------------------------------------------------
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (width > 0) {
          setContainerWidth(width);
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // -------------------------------------------------------------------
  // IntersectionObserver — track which page is most visible
  // -------------------------------------------------------------------
  useEffect(() => {
    if (!containerRef.current || numPages === null) return;

    const visibilityMap = new Map<string, number>();

    observerRef.current?.disconnect();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const page = (entry.target as HTMLElement).dataset.pageNumber;
          if (page) {
            visibilityMap.set(page, entry.intersectionRatio);
          }
        }

        let maxRatio = 0;
        let mostVisiblePage: number | null = null;
        for (const [pageStr, ratio] of visibilityMap) {
          if (ratio > maxRatio) {
            maxRatio = ratio;
            mostVisiblePage = Number(pageStr);
          }
        }

        if (mostVisiblePage !== null) {
          onPageChangedRef.current?.(mostVisiblePage);
        }
      },
      {
        root: containerRef.current,
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    const pageEls =
      containerRef.current.querySelectorAll("[data-page-number]");
    pageEls.forEach((el) => observer.observe(el));

    observerRef.current = observer;

    return () => observer.disconnect();
  }, [numPages]);

  // -------------------------------------------------------------------
  // Scroll-to-page
  // -------------------------------------------------------------------
  useEffect(() => {
    if (scrollToPage === null) return;

    const pageEl = containerRef.current?.querySelector(
      `[data-page-number="${scrollToPage}"]`,
    );
    pageEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [scrollToPage]);

  // -------------------------------------------------------------------
  // Page load success handler
  // -------------------------------------------------------------------
  const handlePageLoadSuccess = useCallback(
    (pageNumber: number) =>
      (page: { originalWidth: number; originalHeight: number }) => {
        setPageDimensions((prev) => {
          const next = new Map(prev);
          next.set(pageNumber, {
            width: page.originalWidth,
            height: page.originalHeight,
          });
          return next;
        });
      },
    [],
  );

  // -------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------

  if (fileUrl === null) return null;

  return (
    <div
      ref={containerRef}
      className="relative w-full max-h-full overflow-auto"
    >
      <Document
        key={retryKey}
        file={fileUrl}
        onLoadSuccess={({ numPages: total }: { numPages: number }) =>
          setNumPages(total)
        }
        loading={<LoadingSkeleton />}
        error={
          <ErrorState
            title="PDF 加载失败"
            message="无法加载合同文件，请检查文件是否完整"
            onRetry={() => setRetryKey((k) => k + 1)}
          />
        }
        noData={
          <EmptyState
            icon={FileText}
            title="无法加载 PDF"
            description="PDF 文件可能已损坏或格式不受支持"
          />
        }
      >
        {numPages !== null &&
          Array.from({ length: numPages }, (_, i) => {
            const pageNumber = i + 1;
            const dims = pageDimensions.get(pageNumber);

            return (
              <div
                key={pageNumber}
                className="relative mb-4 shadow-sm"
                data-page-number={pageNumber}
              >
                <Page
                  pageNumber={pageNumber}
                  width={containerWidth}
                  onLoadSuccess={handlePageLoadSuccess(pageNumber)}
                  loading={<PageSkeleton />}
                  error={<PageError pageNumber={pageNumber} />}
                />

                {dims && highlightsByPage.has(pageNumber) && (
                  <PdfHighlightLayer
                    pageNumber={pageNumber}
                    pageWidth={dims.width}
                    pageHeight={dims.height}
                    highlights={highlightsByPage.get(pageNumber)!}
                    activeClauseId={activeClauseId}
                    hoveredClauseId={hoveredClauseId}
                    onHighlightClick={onHighlightClick}
                    onHighlightHover={onHighlightHover}
                  />
                )}
              </div>
            );
          })}
      </Document>
    </div>
  );
}
