"use client";

import { AlertTriangle, TrendingDown, CheckCircle, Lightbulb, Search } from "lucide-react";
import { RISK_COLORS } from "@/lib/constants";
import { RiskBadge } from "./risk-badge";
import type { RiskLevel, ContractClause } from "@/types/domain";
import type { RiskAnnotation } from "@/lib/risk-markup";

interface AnnotationDetailProps {
  clause: ContractClause;
  annotation: RiskAnnotation | null;
}

interface AnnotationRowProps {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  iconColor: string;
  label: string;
  content: string;
}

function AnnotationRow({ icon: Icon, iconColor, label, content }: AnnotationRowProps) {
  return (
    <div className="flex gap-3 px-3 py-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: iconColor }} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-gray-400">{label}</p>
        <p className="mt-0.5 text-sm text-gray-700">{content}</p>
      </div>
    </div>
  );
}

export function AnnotationDetail({ clause, annotation }: AnnotationDetailProps) {
  if (!annotation) {
    return (
      <>
        <div>
          <p className="text-xs font-medium text-gray-500">风险分析</p>
          <p className="mt-1 text-sm text-gray-700">{clause.explanation}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500">修改建议</p>
          <p className="mt-1 text-sm text-gray-700">{clause.suggestion}</p>
        </div>
      </>
    );
  }

  const levelColor = RISK_COLORS[annotation.level];

  return (
    <div
      className="rounded-lg border"
      style={{ borderColor: levelColor.border }}
    >
      <div
        className="flex items-center gap-2 rounded-t-lg px-3 py-2 text-xs font-medium"
        style={{ backgroundColor: levelColor.bg, color: levelColor.text }}
      >
        <RiskBadge level={annotation.level} score={clause.riskScore} />
        <span>风险批注详情</span>
      </div>

      <div className="divide-y" style={{ borderColor: levelColor.border }}>
        <AnnotationRow
          icon={AlertTriangle}
          iconColor={levelColor.dot}
          label="具体风险描述"
          content={annotation.riskDescription}
        />
        <AnnotationRow
          icon={TrendingDown}
          iconColor={levelColor.dot}
          label="可能后果"
          content={annotation.consequence}
        />
        <AnnotationRow
          icon={CheckCircle}
          iconColor={levelColor.dot}
          label="处理建议"
          content={annotation.action}
        />
      </div>
    </div>
  );
}
