"use client";

import { RISK_LEVEL_LABELS, RISK_COLORS, PDF_HIGHLIGHT_OPACITY } from "@/lib/constants";
import { hexToRgb } from "@/lib/utils";
import type { RiskLevel } from "@/types/domain";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HighlightRegion {
  clauseId: string;
  riskLevel: RiskLevel;
  boundingBoxes: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

interface PdfHighlightLayerProps {
  pageNumber: number;
  pageWidth: number;
  pageHeight: number;
  highlights: HighlightRegion[];
  activeClauseId: string | null;
  hoveredClauseId: string | null;
  onHighlightClick: (clauseId: string) => void;
  onHighlightHover: (clauseId: string | null) => void;
}

// ---------------------------------------------------------------------------
// Risk overlay colour presets — derived from RISK_COLORS for consistency
// ---------------------------------------------------------------------------

function buildRiskOverlay(): Record<
  RiskLevel,
  { baseRgb: string; fillOpacity: number; strokeOpacity: number }
> {
  const levels: RiskLevel[] = ["high", "medium", "low", "info"];
  const result = {} as Record<RiskLevel, { baseRgb: string; fillOpacity: number; strokeOpacity: number }>;
  for (const level of levels) {
    const { r, g, b } = hexToRgb(RISK_COLORS[level].dot);
    result[level] = {
      baseRgb: `${r}, ${g}, ${b}`,
      fillOpacity: PDF_HIGHLIGHT_OPACITY[level].fill,
      strokeOpacity: PDF_HIGHLIGHT_OPACITY[level].stroke,
    };
  }
  return result;
}

const RISK_OVERLAY = buildRiskOverlay();

const { hoverBoost: HOVER_FILL_BOOST, activeBoost: ACTIVE_FILL_BOOST, activeStrokeWidth: ACTIVE_STROKE_WIDTH } = PDF_HIGHLIGHT_OPACITY;
const HOVER_STROKE_BOOST = PDF_HIGHLIGHT_OPACITY.hoverBoost;
const ACTIVE_STROKE_BOOST = PDF_HIGHLIGHT_OPACITY.activeBoost;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PdfHighlightLayer({
  pageWidth,
  pageHeight,
  highlights,
  activeClauseId,
  hoveredClauseId,
  onHighlightClick,
  onHighlightHover,
}: PdfHighlightLayerProps) {
  if (highlights.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes highlight-pulse {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.4); }
        }
      `}</style>

      <svg
        viewBox={`0 0 ${pageWidth} ${pageHeight}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {highlights.map((highlight) => {
          const colors = RISK_OVERLAY[highlight.riskLevel];
          const isActive = highlight.clauseId === activeClauseId;
          const isHovered = highlight.clauseId === hoveredClauseId;

          const fillOpacity = Math.min(
            1,
            colors.fillOpacity +
              (isActive ? ACTIVE_FILL_BOOST : isHovered ? HOVER_FILL_BOOST : 0),
          );
          const strokeOpacity = Math.min(
            1,
            colors.strokeOpacity +
              (isActive
                ? ACTIVE_STROKE_BOOST
                : isHovered
                  ? HOVER_STROKE_BOOST
                  : 0),
          );
          const strokeWidth = isActive ? ACTIVE_STROKE_WIDTH : 1;

          const fillColor = `rgba(${colors.baseRgb}, ${fillOpacity})`;
          const strokeColor = `rgba(${colors.baseRgb}, ${strokeOpacity})`;

          return (
            <g key={highlight.clauseId}>
              {highlight.boundingBoxes.map((box, index) => {
                // PDF origin is bottom-left; SVG origin is top-left.
                const svgY = pageHeight - box.y - box.height;

                return (
                  <g key={`${highlight.clauseId}-${index}`}>
                    {/* Hit area — wider transparent rect for easier interaction */}
                    <rect
                      x={Math.max(0, box.x - 4)}
                      y={Math.max(0, svgY - 4)}
                      width={box.width + 8}
                      height={box.height + 8}
                      fill="transparent"
                      className="pointer-events-auto cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`风险等级: ${RISK_LEVEL_LABELS[highlight.riskLevel]}`}
                      onClick={() => onHighlightClick(highlight.clauseId)}
                      onMouseEnter={() => onHighlightHover(highlight.clauseId)}
                      onMouseLeave={() => onHighlightHover(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onHighlightClick(highlight.clauseId);
                        }
                      }}
                    />
                    {/* Visible highlight */}
                    <rect
                      x={box.x}
                      y={svgY}
                      width={box.width}
                      height={box.height}
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      rx={2}
                      className="pointer-events-none transition-all duration-150"
                      style={
                        isActive
                          ? { animation: "highlight-pulse 0.6s ease-in-out 2" }
                          : undefined
                      }
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </>
  );
}
