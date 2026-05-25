"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, XCircle, Search } from "lucide-react";
import { RISK_COLORS } from "@/lib/constants";
import {
  checkBatchConsistency,
  type BatchInconsistency,
} from "@/lib/risk-markup";
import type { ContractClause } from "@/types/domain";

interface BatchConsistencyPanelProps {
  clauses: ContractClause[];
  onFocusClause: (clauseId: string) => void;
}

function makeDismissKey(item: BatchInconsistency): string {
  return `${item.type}:${item.relatedClauseIds.sort().join(",")}`;
}

interface ConsistencyGroupProps {
  title: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
  items: BatchInconsistency[];
  onFocusClause: (clauseId: string) => void;
  onDismiss: (item: BatchInconsistency) => void;
}

function ConsistencyGroup({
  title,
  icon: Icon,
  color,
  items,
  onFocusClause,
  onDismiss,
}: ConsistencyGroupProps) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4" style={{ color }} />
        <span className="text-sm font-medium text-gray-700">
          {title} ({items.length})
        </span>
      </div>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div
            key={i}
            className="rounded-lg border border-gray-200 bg-gray-50/50 px-3 py-2"
          >
            <p className="text-sm text-gray-700">{item.description}</p>
            <p className="mt-1 text-xs text-gray-400">
              涉及条款: {item.relatedClauseIds.slice(0, 3).join(", ")}
              {item.relatedClauseIds.length > 3 && " ..."}
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="text-xs font-medium text-gray-600 hover:text-gray-900"
                onClick={() => onFocusClause(item.relatedClauseIds[0])}
              >
                查看条款
              </button>
              <button
                type="button"
                className="text-xs text-gray-400 hover:text-gray-600"
                onClick={() => onDismiss(item)}
              >
                忽略
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BatchConsistencyPanel({ clauses, onFocusClause }: BatchConsistencyPanelProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const inconsistencies = useMemo(
    () =>
      checkBatchConsistency(
        clauses.map((c) => ({
          id: c.id,
          clauseText: c.clauseText,
          riskLevel: c.riskLevel,
          category: c.category,
          pageNumber: c.pageNumber,
        })),
      ),
    [clauses],
  );

  const visible = inconsistencies.filter((i) => !dismissed.has(makeDismissKey(i)));

  if (visible.length === 0) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3">
        <p className="text-sm text-green-800">所有条款标注一致性检查通过</p>
      </div>
    );
  }

  const grouped = {
    same_category_diff_level: visible.filter(
      (i) => i.type === "same_category_diff_level",
    ),
    same_word_diff_level: visible.filter((i) => i.type === "same_word_diff_level"),
    missing_risk_word: visible.filter((i) => i.type === "missing_risk_word"),
  };

  const totalCounts = {
    passed: inconsistencies.length - visible.length,
    warnings: visible.filter((v) => v.severity !== "high").length,
    errors: visible.filter((v) => v.severity === "high").length,
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">批量一致性检查</CardTitle>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-green-600">通过 {totalCounts.passed}</span>
            {totalCounts.warnings > 0 && (
              <span className="text-amber-600">警告 {totalCounts.warnings}</span>
            )}
            {totalCounts.errors > 0 && (
              <span className="text-red-600">错误 {totalCounts.errors}</span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {grouped.same_category_diff_level.length > 0 && (
          <ConsistencyGroup
            title="同类型条款风险等级不一致"
            icon={AlertTriangle}
            color={RISK_COLORS.medium.dot}
            items={grouped.same_category_diff_level}
            onFocusClause={onFocusClause}
            onDismiss={(item) =>
              setDismissed((prev) => new Set([...prev, makeDismissKey(item)]))
            }
          />
        )}
        {grouped.same_word_diff_level.length > 0 && (
          <ConsistencyGroup
            title="同一风险词汇等级冲突"
            icon={XCircle}
            color={RISK_COLORS.high.dot}
            items={grouped.same_word_diff_level}
            onFocusClause={onFocusClause}
            onDismiss={(item) =>
              setDismissed((prev) => new Set([...prev, makeDismissKey(item)]))
            }
          />
        )}
        {grouped.missing_risk_word.length > 0 && (
          <ConsistencyGroup
            title="可能遗漏的风险标记"
            icon={Search}
            color={RISK_COLORS.info.dot}
            items={grouped.missing_risk_word}
            onFocusClause={onFocusClause}
            onDismiss={(item) =>
              setDismissed((prev) => new Set([...prev, makeDismissKey(item)]))
            }
          />
        )}
      </CardContent>
    </Card>
  );
}
