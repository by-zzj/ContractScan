"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskBar } from "./risk-badge";
import { RiskBadge } from "./risk-badge";
import { RISK_COLORS, RISK_LEVEL_LABELS, CLAUSE_CATEGORY_LABELS } from "@/lib/constants";
import type { RiskLevel, Contract, ContractClause } from "@/types/domain";

interface RiskOverviewPanelProps {
  contract: Contract;
  clauses: ContractClause[];
  riskDistribution: { high: number; medium: number; low: number; info: number };
}

interface DomainSummary {
  category: string;
  count: number;
  maxLevel: RiskLevel;
}

function computeRiskDomains(clauses: ContractClause[]): DomainSummary[] {
  const domainMap = new Map<string, { count: number; levels: RiskLevel[] }>();

  for (const c of clauses) {
    const entry = domainMap.get(c.category) ?? { count: 0, levels: [] };
    entry.count++;
    entry.levels.push(c.riskLevel);
    domainMap.set(c.category, entry);
  }

  return [...domainMap.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([category, data]) => {
      const maxLevel: RiskLevel = data.levels.includes("high")
        ? "high"
        : data.levels.includes("medium")
          ? "medium"
          : "low";
      return { category, count: data.count, maxLevel };
    });
}

function computePriorityItems(clauses: ContractClause[]): ContractClause[] {
  return clauses
    .filter((c) => c.riskLevel === "high" || c.riskLevel === "medium")
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 3);
}

function scoreToLevel(score: number | null): RiskLevel {
  if (score === null) return "info";
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export function RiskOverviewPanel({ contract, clauses, riskDistribution }: RiskOverviewPanelProps) {
  const domains = useMemo(() => computeRiskDomains(clauses), [clauses]);
  const priorities = useMemo(() => computePriorityItems(clauses), [clauses]);
  const scoreLevel = scoreToLevel(contract.overallRiskScore);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">合同风险概览</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Score gauge */}
          <div className="flex flex-col items-center justify-center">
            <div
              className="flex h-24 w-24 items-center justify-center rounded-full border-4"
              style={{ borderColor: RISK_COLORS[scoreLevel].dot }}
            >
              <span className="text-3xl font-bold text-gray-900">
                {contract.overallRiskScore ?? "-"}
              </span>
            </div>
            <p className="mt-2 text-sm text-gray-500">
              综合评分{" "}
              <span style={{ color: RISK_COLORS[scoreLevel].text }}>
                {RISK_LEVEL_LABELS[scoreLevel]}
              </span>
            </p>
          </div>

          {/* Distribution */}
          <div>
            {(["high", "medium", "low", "info"] as const).map((level) => (
              <div key={level} className="flex items-center justify-between py-1">
                <span className="text-sm text-gray-600">{RISK_LEVEL_LABELS[level]}</span>
                <span className="text-sm font-medium text-gray-900">{riskDistribution[level]}</span>
              </div>
            ))}
            <RiskBar
              high={riskDistribution.high}
              medium={riskDistribution.medium}
              low={riskDistribution.low}
              info={riskDistribution.info}
              className="mt-2"
            />
          </div>

          {/* Domains */}
          <div className="space-y-2">
            {domains.map((domain) => (
              <div key={domain.category}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">
                    {CLAUSE_CATEGORY_LABELS[domain.category] || domain.category}
                  </span>
                  <span className="text-gray-400">{domain.count}条</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (domain.count / clauses.length) * 100)}%`,
                      backgroundColor: RISK_COLORS[domain.maxLevel].dot,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority items */}
        {priorities.length > 0 && (
          <div className="mt-6 border-t border-gray-100 pt-4">
            <h4 className="mb-3 text-sm font-semibold text-gray-700">优先处理事项</h4>
            <div className="space-y-2">
              {priorities.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-lg bg-gray-50 px-3 py-2"
                >
                  <span className="mt-0.5 text-xs font-bold text-gray-400">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        第{item.pageNumber ?? "?"}页 ·{" "}
                        {CLAUSE_CATEGORY_LABELS[item.category] || item.category}
                      </span>
                      <RiskBadge level={item.riskLevel} score={item.riskScore} />
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">
                      {item.clauseText}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">
                      {item.explanation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
