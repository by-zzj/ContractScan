"use client";

import { AlertTriangle, Lightbulb, Info } from "lucide-react";
import { RISK_COLORS } from "@/lib/constants";
import type { ContractClause, RiskLevel } from "@/types/domain";
import type { RiskAnnotation } from "@/lib/risk-markup";

interface AnnotationDetailProps {
  clause: ContractClause;
  annotation: RiskAnnotation | null;
}

function getRiskColor(level: string) {
  const key = level as keyof typeof RISK_COLORS;
  return RISK_COLORS[key] || RISK_COLORS.medium;
}

export function AnnotationDetail({ clause, annotation }: AnnotationDetailProps) {
  const riskColor = getRiskColor(clause.riskLevel);

  return (
    <div className="space-y-3">
      {/* Primary risk annotation note (if available from markup) */}
      {annotation && (
        <div className="flex gap-3 rounded-lg bg-amber-50 p-3 border border-amber-200">
          <AlertTriangle
            className="h-5 w-5 shrink-0 mt-0.5"
            style={{ color: riskColor.dot }}
          />
          <div>
            <p className="text-xs font-medium text-amber-700">关键风险点</p>
            <p className="mt-0.5 text-sm text-amber-900">
              {annotation.riskDescription}
            </p>
            {annotation.consequence && (
              <p className="mt-1 text-xs text-amber-700">
                后果：{annotation.consequence}
              </p>
            )}
            {annotation.action && (
              <p className="mt-0.5 text-xs text-amber-700">
                建议：{annotation.action}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Risk Explanation */}
      <div className="flex gap-3 rounded-lg bg-gray-50 p-3">
        <AlertTriangle
          className="h-5 w-5 shrink-0 mt-0.5"
          style={{ color: riskColor.dot }}
        />
        <div>
          <p className="text-xs font-medium text-gray-500">风险分析</p>
          <p className="mt-0.5 text-sm text-gray-700">{clause.explanation}</p>
        </div>
      </div>

      {/* Suggestion */}
      <div className="flex gap-3 rounded-lg bg-blue-50 p-3">
        <Lightbulb className="h-5 w-5 shrink-0 mt-0.5 text-blue-600" />
        <div>
          <p className="text-xs font-medium text-gray-500">修改建议</p>
          <p className="mt-0.5 text-sm text-gray-700">{clause.suggestion}</p>
        </div>
      </div>

      {/* Score + Meta */}
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Info className="h-3.5 w-3.5" />
        <span>风险评分：</span>
        <span className="font-semibold" style={{ color: riskColor.dot }}>
          {clause.riskScore}/100
        </span>
        {clause.pageNumber && (
          <>
            <span className="mx-1">·</span>
            <span>第 {clause.pageNumber} 页</span>
          </>
        )}
      </div>
    </div>
  );
}
