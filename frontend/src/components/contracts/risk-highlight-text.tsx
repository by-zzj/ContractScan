"use client";

import { RISK_COLORS } from "@/lib/constants";
import type { RiskLevel } from "@/types/domain";
import type { TextSegment } from "@/lib/risk-markup";

interface RiskHighlightTextProps {
  segments: TextSegment[];
  clauseRiskLevel: RiskLevel;
}

function highlightClass(level: RiskLevel): string {
  const map: Record<RiskLevel, string> = {
    high: "rounded px-0.5 font-medium",
    medium: "rounded px-0.5 font-medium",
    low: "rounded px-0.5 font-medium",
    info: "rounded px-0.5 font-medium",
  };
  return map[level];
}

export function RiskHighlightText({ segments, clauseRiskLevel }: RiskHighlightTextProps) {
  if (segments.length === 0) return null;

  return (
    <span>
      {segments.map((seg, i) => {
        if (seg.type === "plain") {
          return <span key={i}>{seg.text}</span>;
        }
        const level = seg.riskLevel ?? clauseRiskLevel;
        const colors = RISK_COLORS[level];
        return (
          <span
            key={i}
            className={highlightClass(level)}
            style={{
              backgroundColor: colors.bg,
              color: colors.text,
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </span>
  );
}
