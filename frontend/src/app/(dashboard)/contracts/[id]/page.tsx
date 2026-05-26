"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Info,
  Loader2,
  Download,
  FileDown,
  Printer,
} from "lucide-react";
import { RiskBadge, RiskBar } from "@/components/contracts/risk-badge";
import { ClauseCard } from "@/components/contracts/clause-card";
import { AnnotationLayout } from "@/components/contracts/annotation-layout";
import { RiskOverviewPanel } from "@/components/contracts/risk-overview-panel";
import { BatchConsistencyPanel } from "@/components/contracts/batch-consistency-panel";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { CONTRACT_STATUS_LABELS } from "@/lib/constants";
import type { Contract, ContractClause } from "@/types/domain";
import { authFetch } from "@/lib/api/client";

type AnalysisData = {
  contract: Contract;
  clauses: ContractClause[];
  riskScore: number;
  riskDistribution: { high: number; medium: number; low: number; info: number };
};

export default function ContractDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeClauseId, setActiveClauseId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [viewMode, setViewMode] = useState<"annotated" | "list">("annotated");
  const [pdfFileUrl, setPdfFileUrl] = useState<string | null>(null);
  const [pdfUrlLoading, setPdfUrlLoading] = useState(true);
  const [scrollToPage, setScrollToPage] = useState<number | null>(null);
  const [highlightedClauseId, setHighlightedClauseId] = useState<string | null>(null);

  // Fetch workspace ID first
  useEffect(() => {
    authFetch("/api/workspaces")
      .then((r) => r.json())
      .then((data) => {
        const workspaces = data.data || [];
        if (workspaces.length > 0) {
          setWorkspaceId(workspaces[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleDownload = useCallback(async () => {
    if (!workspaceId) return;
    setDownloading(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/contracts/${id}/download`);
      const json = await res.json();
      if (json.data?.downloadUrl) {
        window.open(json.data.downloadUrl, "_blank");
      } else {
        toast.error(json.error?.message || "无法获取文件下载链接");
      }
    } catch {
      toast.error("文件下载失败，请稍后重试");
    } finally {
      setDownloading(false);
    }
  }, [id]);

  const handleExportJSON = useCallback(() => {
    if (!data) return;
    const report = {
      exportedAt: new Date().toISOString(),
      contract: data.contract,
      riskDistribution: data.riskDistribution,
      riskScore: data.riskScore,
      clauses: data.clauses.map((c) => ({
        clauseText: c.clauseText,
        riskLevel: c.riskLevel,
        riskScore: c.riskScore,
        category: c.category,
        explanation: c.explanation,
        suggestion: c.suggestion,
        suggestedLanguage: c.suggestedLanguage,
        isRiskAccepted: c.isRiskAccepted,
        userNote: c.userNote,
        pageNumber: c.pageNumber,
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.contract.fileName.replace(/\.[^.]+$/, "")}-analysis.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const handlePrintReport = useCallback(() => {
    window.open(`/contracts/${id}/report`, "_blank");
  }, [id]);

  const fetchContract = useCallback(async () => {
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/contracts/${id}`);
      if (!res.ok) throw new Error("加载合同失败");
      const json = await res.json();

      const clausesRes = await authFetch(`/api/workspaces/${workspaceId}/contracts/${id}/analysis`);
      if (!clausesRes.ok) throw new Error("加载条款失败");
      const clausesJson = await clausesRes.json();

      const clauses: ContractClause[] = clausesJson.data || [];
      const dist = { high: 0, medium: 0, low: 0, info: 0 };
      for (const c of clauses) {
        if (c.riskLevel in dist) dist[c.riskLevel as keyof typeof dist]++;
      }

      setData({
        contract: json.data,
        clauses,
        riskScore: json.data?.overallRiskScore ?? 0,
        riskDistribution: dist,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [id, workspaceId]);

  useEffect(() => {
    if (workspaceId) {
      queueMicrotask(() => fetchContract());
    }
  }, [fetchContract, workspaceId]);

  // Fetch signed PDF URL for annotated view
  useEffect(() => {
    if (!data) return;
    const { contract } = data;

    if (contract.fileType !== "pdf" || contract.filePath.startsWith("samples/")) {
      queueMicrotask(() => setPdfUrlLoading(false));
      return;
    }

    let cancelled = false;

    authFetch(`/api/workspaces/${workspaceId}/contracts/${id}/download`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json.data?.downloadUrl) {
          setPdfFileUrl(json.data.downloadUrl);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setPdfUrlLoading(false);
      });

    return () => { cancelled = true; };
  }, [data, id]);

  // Poll while analyzing
  useEffect(() => {
    if (!data || data.contract.status === "completed" || data.contract.status === "failed") return;

    const interval = setInterval(() => {
      authFetch(`/api/workspaces/${workspaceId}/contracts/${id}`)
        .then((r) => r.json())
        .then((json) => {
          if (json.data?.status === "completed" || json.data?.status === "failed") {
            fetchContract();
          }
        })
        .catch(() => {});
    }, 3000);

    return () => clearInterval(interval);
  }, [data?.contract.status, id, fetchContract]);

  const sortOrder = { high: 0, medium: 1, low: 2, info: 3 };
  const sortedClauses = [...(data?.clauses || [])].sort(
    (a, b) => sortOrder[a.riskLevel] - sortOrder[b.riskLevel] || b.riskScore - a.riskScore,
  );

  const handleClauseSelect = useCallback(
    (clauseId: string) => {
      setActiveClauseId((prev) => (prev === clauseId ? null : clauseId));
      const clause = data?.clauses.find((c) => c.id === clauseId);
      if (clause?.pageNumber) {
        setScrollToPage(clause.pageNumber);
      }
    },
    [data?.clauses],
  );

  const handleFocusClause = useCallback(
    (clauseId: string) => {
      setActiveClauseId(clauseId);
      const clause = data?.clauses.find((c) => c.id === clauseId);
      if (clause?.pageNumber) {
        setScrollToPage(clause.pageNumber);
      }
      document
        .querySelector(`[data-clause-id="${clauseId}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    [data?.clauses],
  );

  if (loading) {
    return (
      <div className="animate-fade-up space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorState
        title="加载失败"
        message={error || "合同不存在或已被删除"}
        onRetry={() => fetchContract()}
        retryLabel="重试"
      />
    );
  }

  const { contract, riskScore, riskDistribution } = data;

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/contracts"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3"
        >
          <ArrowLeft className="h-4 w-4" /> 返回合同列表
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{contract.fileName}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {CONTRACT_STATUS_LABELS[contract.status] || contract.status}
              {contract.pageCount && ` · ${contract.pageCount} 页`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloading ? "加载中..." : "查看原件"}
            </button>
            {contract.status === "completed" && (
              <>
                <button
                  onClick={handleExportJSON}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <FileDown className="h-4 w-4" />
                  导出 JSON
                </button>
                <button
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
                >
                  <Printer className="h-4 w-4" />
                  打印报告
                </button>
              </>
            )}
            {contract.overallRiskScore != null && (
              <div className="shrink-0 text-right">
                <p className="text-sm text-gray-500">综合风险评分</p>
                <p className="text-3xl font-bold text-gray-900">
                  {contract.overallRiskScore}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status: Analyzing */}
      {contract.status === "analyzing" && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <div>
            <p className="font-medium text-blue-900">AI 正在分析中</p>
            <p className="text-sm text-blue-700">正在逐条分析合同条款，请稍候...</p>
          </div>
        </div>
      )}

      {/* Status: Failed */}
      {contract.status === "failed" && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-4">
          <p className="font-medium text-red-800">分析失败</p>
          <p className="mt-1 text-sm text-red-700">
            分析过程中遇到错误，请尝试重新上传文件。
          </p>
        </div>
      )}

      {/* Risk Summary Cards */}
      {contract.status === "completed" && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "高风险", value: riskDistribution.high, icon: ShieldAlert, color: "text-red-600", bg: "bg-red-50" },
              { label: "中风险", value: riskDistribution.medium, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50" },
              { label: "低风险", value: riskDistribution.low, icon: ShieldCheck, color: "text-green-600", bg: "bg-green-50" },
              { label: "提示", value: riskDistribution.info, icon: Info, color: "text-blue-600", bg: "bg-blue-50" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.bg}`}>
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                    <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <RiskBar
            high={riskDistribution.high}
            medium={riskDistribution.medium}
            low={riskDistribution.low}
            info={riskDistribution.info}
          />

          <RiskOverviewPanel
            contract={contract}
            clauses={sortedClauses}
            riskDistribution={riskDistribution}
          />

          <BatchConsistencyPanel
            clauses={sortedClauses}
            onFocusClause={handleFocusClause}
          />

          {(() => {
            const isPdf = contract.fileType === "pdf";
            const isSample = contract.filePath?.startsWith("samples/");
            const canShowPdfView = isPdf && !isSample && pdfFileUrl !== null;

            if (!canShowPdfView) {
              return (
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    条款分析结果（{sortedClauses.length} 条）
                  </h2>
                  <div className="mt-3 space-y-3">
                    {sortedClauses.map((clause) => (
                      <div key={clause.id} data-clause-id={clause.id}>
                        <ClauseCard
                          clause={clause}
                          contractId={contract.id}
                          workspaceId={workspaceId!}
                          isActive={activeClauseId === clause.id}
                          isHighlighted={highlightedClauseId === clause.id}
                          onClick={() => setActiveClauseId(activeClauseId === clause.id ? null : clause.id)}
                          onUpdate={(updated) => {
                            setData((prev) => {
                              if (!prev) return prev;
                              return {
                              ...prev,
                              clauses: prev.clauses.map((c) => c.id === updated.id ? updated : c),
                            };
                          });
                        }}
                      />
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <Tabs
                value={viewMode}
                onValueChange={(v) => setViewMode(v as "annotated" | "list")}
              >
                <TabsList>
                  <TabsTrigger value="annotated">PDF 标注视图</TabsTrigger>
                  <TabsTrigger value="list">列表视图</TabsTrigger>
                </TabsList>

                <TabsContent value="annotated">
                  {pdfUrlLoading ? (
                    <div className="flex items-center justify-center rounded-lg border border-gray-200 bg-white py-20">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin text-gray-400" />
                      <span className="text-sm text-gray-500">正在加载 PDF...</span>
                    </div>
                  ) : (
                    <AnnotationLayout
                      fileUrl={pdfFileUrl}
                      clauses={sortedClauses}
                      workspaceId={workspaceId!}
                      activeClauseId={activeClauseId}
                      highlightedClauseId={highlightedClauseId}
                      scrollToPage={scrollToPage}
                      onClauseSelect={handleClauseSelect}
                      onClauseUpdate={(updated) => {
                        setData((prev) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            clauses: prev.clauses.map((c) => c.id === updated.id ? updated : c),
                          };
                        });
                      }}
                      onHighlightClick={(clauseId) => {
                        setActiveClauseId(clauseId);
                      }}
                      onHighlightHover={setHighlightedClauseId}
                      onPageChanged={(pageNumber) => {
                        const firstClauseOnPage = sortedClauses.find((c) => c.pageNumber === pageNumber);
                        if (firstClauseOnPage) {
                          setHighlightedClauseId(firstClauseOnPage.id);
                        }
                      }}
                    />
                  )}
                </TabsContent>

                <TabsContent value="list">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      条款分析结果（{sortedClauses.length} 条）
                    </h2>
                    <div className="mt-3 space-y-3">
                      {sortedClauses.map((clause) => (
                        <div key={clause.id} data-clause-id={clause.id}>
                          <ClauseCard
                            clause={clause}
                            contractId={contract.id}
                            workspaceId={workspaceId!}
                            isActive={activeClauseId === clause.id}
                            isHighlighted={highlightedClauseId === clause.id}
                            onClick={() => setActiveClauseId(activeClauseId === clause.id ? null : clause.id)}
                            onUpdate={(updated) => {
                              setData((prev) => {
                                if (!prev) return prev;
                                return {
                                  ...prev,
                                  clauses: prev.clauses.map((c) => c.id === updated.id ? updated : c),
                                };
                              });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            );
          })()}
        </>
      )}

      {contract.status === "completed" && sortedClauses.length === 0 && (
        <EmptyState
          icon={FileText}
          title="未找到条款"
          description="该合同未检测到可分析的条款"
        />
      )}
    </div>
  );
}
