"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Printer, Loader2 } from "lucide-react";
import { RiskBadge } from "@/components/contracts/risk-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { RISK_LEVEL_LABELS, CLAUSE_CATEGORY_LABELS, CONTRACT_STATUS_LABELS } from "@/lib/constants";
import type { Contract, ContractClause } from "@/types/domain";
import { authFetch } from "@/lib/api/client";

interface ReportData {
  contract: Contract;
  clauses: ContractClause[];
}

export default function ReportPage() {
  const params = useParams();
  const id = params.id as string;
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch workspace ID first
  useEffect(() => {
    authFetch("/api/workspaces")
      .then((r) => r.json())
      .then((d) => {
        const workspaces = d.data || [];
        if (workspaces.length > 0) setWorkspaceId(workspaces[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!workspaceId) return;
    async function load() {
      try {
        const [contractRes, clausesRes] = await Promise.all([
          authFetch(`/api/workspaces/${workspaceId}/contracts/${id}`),
          authFetch(`/api/workspaces/${workspaceId}/contracts/${id}/analysis`),
        ]);
        if (!contractRes.ok) throw new Error("加载合同失败");
        const contractJson = await contractRes.json();
        const clausesJson = await clausesRes.json();
        setData({
          contract: contractJson.data,
          clauses: clausesJson.data || [],
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, workspaceId]);

  useEffect(() => {
    if (data) {
      window.print();
    }
  }, [data]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-sm text-gray-500">正在生成报告...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-white p-8">
        <ErrorState
          title="加载失败"
          message={error || "无法加载报告数据"}
          onRetry={() => window.location.reload()}
          retryLabel="重试"
        />
      </div>
    );
  }

  const { contract, clauses } = data;

  const riskDist = { high: 0, medium: 0, low: 0, info: 0 };
  for (const c of clauses) {
    if (c.riskLevel in riskDist) riskDist[c.riskLevel as keyof typeof riskDist]++;
  }
  const totalClauses = clauses.length || 1;

  const sortOrder: Record<string, number> = { high: 0, medium: 1, low: 2, info: 3 };
  const sortedClauses = [...clauses].sort(
    (a, b) => (sortOrder[a.riskLevel] ?? 3) - (sortOrder[b.riskLevel] ?? 3) || b.riskScore - a.riskScore,
  );

  return (
    <div className="min-h-screen bg-white print:bg-white">
      {/* No-print header */}
      <div className="no-print fixed top-0 left-0 right-0 z-10 border-b border-gray-200 bg-white px-6 py-3 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">打印报告</h1>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <Printer className="h-4 w-4" /> 打印
        </button>
      </div>

      {/* Report content */}
      <article className="mx-auto max-w-4xl px-6 pt-20 pb-16 print:pt-0 print:pb-0 print:max-w-none print:px-8">
        {/* Header */}
        <header className="border-b border-gray-200 pb-6 mb-8">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 print:text-3xl">
                合同风险分析报告
              </h1>
              <p className="mt-2 text-lg font-semibold text-gray-700">{contract.fileName}</p>
              <p className="mt-1 text-sm text-gray-500">
                生成日期：{new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
            {contract.overallRiskScore != null && (
              <div className="text-right">
                <p className="text-sm text-gray-500">综合风险评分</p>
                <p className="text-4xl font-extrabold text-gray-900">{contract.overallRiskScore}</p>
                <p className="text-xs text-gray-400">满分 100</p>
              </div>
            )}
          </div>
        </header>

        {/* Summary */}
        <section className="mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-3">风险评估摘要</h2>
          <div className="grid grid-cols-4 gap-4 print:grid-cols-4">
            {(["high", "medium", "low", "info"] as const).map((level) => (
              <div
                key={level}
                className="rounded-lg border border-gray-200 p-3 text-center"
              >
                <p className="text-xs text-gray-500">{RISK_LEVEL_LABELS[level]}</p>
                <p className="text-2xl font-bold text-gray-900">{riskDist[level]}</p>
                <p className="text-xs text-gray-400">
                  {totalClauses > 0 ? Math.round((riskDist[level] / totalClauses) * 100) : 0}%
                </p>
              </div>
            ))}
          </div>
          {contract.pageCount && (
            <p className="mt-2 text-sm text-gray-500">
              共 {contract.pageCount} 页 · {sortedClauses.length} 条风险条款
            </p>
          )}
        </section>

        {/* Clause Details */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-3">条款风险明细</h2>
          <div className="space-y-4">
            {sortedClauses.map((clause, i) => (
              <div
                key={clause.id}
                className="rounded-lg border border-gray-200 p-4 print:break-inside-avoid"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-medium text-gray-400">#{clause.pageNumber || i + 1}</span>
                  <RiskBadge level={clause.riskLevel} score={clause.riskScore} />
                  <span className="text-xs text-gray-500">
                    {CLAUSE_CATEGORY_LABELS[clause.category] || clause.category}
                  </span>
                  {clause.isRiskAccepted && (
                    <span className="text-xs text-green-600">· 已接受</span>
                  )}
                </div>

                <div className="rounded bg-gray-50 p-3 mb-3">
                  <p className="text-sm text-gray-700 font-medium">原文条款：</p>
                  <p className="mt-1 text-sm text-gray-600">{clause.clauseText}</p>
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-medium text-gray-500">风险分析</p>
                    <p className="text-sm text-gray-700">{clause.explanation}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">修改建议</p>
                    <p className="text-sm text-gray-700">{clause.suggestion}</p>
                  </div>
                  {clause.suggestedLanguage && (
                    <div>
                      <p className="text-xs font-medium text-gray-500">建议替代条款</p>
                      <p className="rounded bg-gray-50 p-2 text-sm text-gray-700 border border-gray-100">
                        {clause.suggestedLanguage}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-12 pt-6 border-t border-gray-200 text-center text-xs text-gray-400 print:mt-8">
          <p>本报告由 ContractScan AI 自动生成 · 仅供参考，不构成法律建议</p>
        </footer>
      </article>

      {/* Print-only styles */}
      <style jsx global>{`
        @media print {
          .no-print { display: none !important; }
          body { font-size: 12px; }
          @page { margin: 1.5cm; }
        }
      `}</style>
    </div>
  );
}
