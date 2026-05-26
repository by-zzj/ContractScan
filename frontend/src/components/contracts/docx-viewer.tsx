"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { cn } from "@/lib/utils";
import { RISK_COLORS } from "@/lib/constants";
import type { HighlightRegion } from "./pdf-highlight-layer";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DocxViewerProps {
  fileUrl: string | null;
  highlights: HighlightRegion[];
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
}

interface DocxHighlightLayerProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  highlights: HighlightRegion[];
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
}

// ---------------------------------------------------------------------------
// DocxViewer
// ---------------------------------------------------------------------------

export function DocxViewer({
  fileUrl,
  highlights,
  activeClauseId,
  hoveredClauseId,
  onHighlightClick,
  onHighlightHover,
}: DocxViewerProps) {
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fileUrl) return;
    setLoading(true);
    setError(null);

    fetch(fileUrl)
      .then((res) => {
        if (!res.ok) throw new Error("加载文档失败");
        return res.text();
      })
      .then((html) => {
        setHtmlContent(html);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "加载失败");
        setLoading(false);
      });
  }, [fileUrl]);

  // Post-process HTML to add data-position attributes for annotation anchoring
  useEffect(() => {
    if (!htmlContent || !containerRef.current) return;
    const timer = setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const paragraphs = container.querySelectorAll(
        "p, h1, h2, h3, h4, h5, h6, li, td, th",
      );
      paragraphs.forEach((el, idx) => {
        (el as HTMLElement).dataset.paragraphIndex = String(idx);
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [htmlContent]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-4">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="DOCX 加载失败"
        message={error}
        onRetry={() => {
          setLoading(true);
          setError(null);
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-h-full overflow-auto bg-white"
    >
      <div
        className="docx-content px-8 py-6 max-w-4xl mx-auto"
        dangerouslySetInnerHTML={
          htmlContent ? { __html: htmlContent } : undefined
        }
      />

      {highlights.length > 0 && (
        <DocxHighlightLayer
          containerRef={containerRef}
          highlights={highlights}
          activeClauseId={activeClauseId}
          hoveredClauseId={hoveredClauseId}
          onHighlightClick={onHighlightClick}
          onHighlightHover={onHighlightHover}
        />
      )}

      <style jsx>{`
        .docx-content {
          font-family: "SimSun", "Noto Serif CJK SC", serif;
          line-height: 2;
          color: #1a1a1a;
        }
        .docx-content :global(p) {
          margin-bottom: 0.5rem;
          text-indent: 2em;
        }
        .docx-content :global(h1),
        .docx-content :global(h2),
        .docx-content :global(h3) {
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          font-weight: 700;
          text-indent: 0;
        }
        .docx-content :global(table) {
          border-collapse: collapse;
          width: 100%;
          margin: 1rem 0;
        }
        .docx-content :global(td),
        .docx-content :global(th) {
          border: 1px solid #ddd;
          padding: 0.5rem 0.75rem;
        }
      `}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DocxHighlightLayer
// ---------------------------------------------------------------------------

function DocxHighlightLayer({
  containerRef,
  highlights,
  activeClauseId,
  hoveredClauseId,
  onHighlightClick,
  onHighlightHover,
}: DocxHighlightLayerProps) {
  const [positions, setPositions] = useState<Map<string, DOMRect[]>>(new Map());

  useEffect(() => {
    const container = containerRef.current;
    if (!container || highlights.length === 0) return;

    const newPositions = new Map<string, DOMRect[]>();
    for (const region of highlights) {
      const paragraphs = container.querySelectorAll("[data-paragraph-index]");
      const rects: DOMRect[] = [];
      paragraphs.forEach((p) => {
        if ((p.textContent || "").length > 10) {
          rects.push(p.getBoundingClientRect());
        }
      });
      if (rects.length > 0) {
        newPositions.set(region.clauseId, rects);
      }
    }
    setPositions(newPositions);
  }, [highlights, containerRef]);

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ top: 0, left: 0 }}
    >
      {highlights.map((region) => {
        const rects = positions.get(region.clauseId);
        if (!rects) return null;

        const isActive = region.clauseId === activeClauseId;
        const isHovered = region.clauseId === hoveredClauseId;
        const riskColor =
          RISK_COLORS[region.riskLevel as keyof typeof RISK_COLORS] ||
          RISK_COLORS.medium;

        return rects.map((rect, idx) => (
          <div
            key={`${region.clauseId}-${idx}`}
            className={cn(
              "absolute pointer-events-auto cursor-pointer transition-all duration-150",
              "rounded-sm border-[1.5px]",
              isActive && "ring-2 ring-primary/40 z-10",
            )}
            style={{
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              backgroundColor: `${riskColor.dot}15`,
              borderColor:
                isActive || isHovered ? riskColor.dot : `${riskColor.dot}40`,
              boxShadow: isHovered
                ? `0 2px 8px ${riskColor.dot}30`
                : "none",
            }}
            onClick={(e) => {
              e.stopPropagation();
              onHighlightClick(region.clauseId);
            }}
            onMouseEnter={() => onHighlightHover(region.clauseId)}
            onMouseLeave={() => onHighlightHover(null)}
          />
        ));
      })}
    </div>
  );
}
