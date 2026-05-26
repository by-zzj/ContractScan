"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { RISK_COLORS } from "@/lib/constants";
import type { RiskLevel } from "@/types/domain";

export interface HighlightRegion {
  clauseId: string;
  riskLevel: RiskLevel;
  boundingBoxes: Array<{ x: number; y: number; width: number; height: number }>;
}

interface PdfHighlightLayerProps {
  pageNumber: number;
  pageWidth: number;   // PDF original width
  pageHeight: number;  // PDF original height
  highlights: HighlightRegion[];
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
}

export function PdfHighlightLayer({
  pageNumber,
  pageWidth,
  pageHeight,
  highlights,
  activeClauseId,
  hoveredClauseId,
  onHighlightClick,
  onHighlightHover,
}: PdfHighlightLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Measure actual rendered width to compute scale factor
  useEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const renderedWidth = entry.contentRect.width;
        if (renderedWidth > 0 && pageWidth > 0) {
          setScale(renderedWidth / pageWidth);
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [pageWidth]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none"
      style={{ width: "100%", height: "100%" }}
    >
      {highlights.map((region) => {
        const isActive = region.clauseId === activeClauseId;
        const isHovered = region.clauseId === hoveredClauseId;
        const riskColor = RISK_COLORS[region.riskLevel];

        return region.boundingBoxes.map((box, boxIdx) => {
          const left = box.x * scale;
          const top = box.y * scale;
          const width = box.width * scale;
          const height = box.height * scale;

          return (
            <div
              key={`${region.clauseId}-${boxIdx}`}
              className={cn(
                "absolute pointer-events-auto cursor-pointer transition-all duration-150",
                "rounded-sm border-[1.5px]",
                isActive && "ring-2 ring-primary/40 z-10",
              )}
              style={{
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
                backgroundColor: `${riskColor.dot}20`,
                borderColor: isActive || isHovered ? riskColor.dot : `${riskColor.dot}60`,
                boxShadow: isHovered
                  ? `0 2px 8px ${riskColor.dot}40`
                  : isActive
                    ? `0 1px 4px ${riskColor.dot}30`
                    : "none",
                transform: isHovered ? "scale(1.01)" : "scale(1)",
              }}
              onClick={(e) => {
                e.stopPropagation();
                onHighlightClick(region.clauseId);
              }}
              onMouseEnter={() => onHighlightHover(region.clauseId)}
              onMouseLeave={() => onHighlightHover(null)}
              title={`条款 ${region.clauseId.slice(0, 8)}`}
            />
          );
        });
      })}
    </div>
  );
}
