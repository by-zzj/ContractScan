"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/api/client";
import {
  FileText,
  Search,
  Upload,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { useContracts } from "@/hooks/use-contracts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { CONTRACT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Contract } from "@/types/domain";

function formatDate(dateStr: string | Date) {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return d.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const statusStyles: Record<string, string> = {
  uploading: "bg-gray-100 text-gray-700",
  pending: "bg-amber-100 text-amber-700",
  analyzing: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
};

export default function ContractsPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  useEffect(() => {
    authFetch("/api/workspaces")
      .then((r) => r.json())
      .then((data) => {
        const workspaces = data.data || [];
if (workspaces.length > 0) setWorkspaceId(workspaces[0].id);
      })
      .catch(() => {});
  }, []);

  const { data, isLoading, isError, refetch } = useContracts({
    workspaceId,
    page,
    pageSize: 20,
    status: statusFilter || undefined,
    search: search || undefined,
  });

  return (
    <div className="animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">合同列表</h2>
          <p className="mt-1 text-gray-500">管理和查看所有已分析的合同</p>
        </div>
        <Link href="/upload">
          <Button>
            <Upload className="h-4 w-4" /> 上传合同
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="搜索合同名称..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1">
          {["", "completed", "analyzing", "pending", "failed"].map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                statusFilter === s
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200",
              )}
            >
              {s ? CONTRACT_STATUS_LABELS[s] || s : "全部"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="mt-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="加载失败"
            message="无法加载合同列表"
            onRetry={() => refetch()}
            retryLabel="重试"
          />
        ) : !data?.data?.length ? (
          <EmptyState
            icon={FileText}
            title="暂无合同"
            description="上传您的第一份合同，AI 将自动分析其中可能存在的风险条款"
            actionLabel="上传合同"
            onAction={() => window.location.href = "/upload"}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-hidden rounded-lg border border-gray-200 bg-white">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <th className="px-4 py-3">文件名</th>
                    <th className="px-4 py-3">状态</th>
                    <th className="px-4 py-3 hidden md:table-cell">风险评分</th>
                    <th className="px-4 py-3 hidden lg:table-cell">风险分布</th>
                    <th className="px-4 py-3 hidden lg:table-cell">大小</th>
                    <th className="px-4 py-3 hidden lg:table-cell">上传时间</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.data.map((contract) => (
                    <tr
                      key={contract.id}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => window.location.href = `/contracts/${contract.id}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-gray-400" />
                          <span className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                            {contract.fileName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", statusStyles[contract.status] || statusStyles.pending)}>
                          {CONTRACT_STATUS_LABELS[contract.status] || contract.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {contract.overallRiskScore != null ? (
                          <span className="text-sm font-medium text-gray-900">
                            {contract.overallRiskScore}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        {(contract.highRiskCount > 0 || contract.mediumRiskCount > 0 || contract.lowRiskCount > 0) ? (
                          <div className="flex items-center gap-1.5">
                            {contract.highRiskCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-xs text-red-600">
                                <span className="h-2 w-2 rounded-full bg-red-500" />
                                {contract.highRiskCount}
                              </span>
                            )}
                            {contract.mediumRiskCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-xs text-amber-600">
                                <span className="h-2 w-2 rounded-full bg-amber-500" />
                                {contract.mediumRiskCount}
                              </span>
                            )}
                            {contract.lowRiskCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-xs text-green-600">
                                <span className="h-2 w-2 rounded-full bg-green-500" />
                                {contract.lowRiskCount}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-sm text-gray-500">
                        {formatSize(contract.fileSize)}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-sm text-gray-500">
                        {formatDate(contract.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden space-y-3">
              {data.data.map((contract) => (
                <div
                  key={contract.id}
                  className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm cursor-pointer hover:border-primary/30 transition-colors"
                  onClick={() => window.location.href = `/contracts/${contract.id}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-gray-400" />
                      <span className="text-sm font-medium text-gray-900 truncate">
                        {contract.fileName}
                      </span>
                    </div>
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium shrink-0", statusStyles[contract.status] || statusStyles.pending)}>
                      {CONTRACT_STATUS_LABELS[contract.status] || contract.status}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                    {contract.overallRiskScore != null && (
                      <span>风险评分: <span className="font-medium text-gray-900">{contract.overallRiskScore}</span></span>
                    )}
                    <span>{formatSize(contract.fileSize)}</span>
                    <span>{formatDate(contract.createdAt)}</span>
                  </div>
                  {(contract.highRiskCount > 0 || contract.mediumRiskCount > 0 || contract.lowRiskCount > 0) && (
                    <div className="mt-1.5 flex items-center gap-2 text-xs">
                      {contract.highRiskCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-red-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                          {contract.highRiskCount} 高
                        </span>
                      )}
                      {contract.mediumRiskCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          {contract.mediumRiskCount} 中
                        </span>
                      )}
                      {contract.lowRiskCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-green-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                          {contract.lowRiskCount} 低
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination */}
            {data.meta.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
                <span>共 {data.meta.total} 份合同</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded p-1 hover:bg-gray-100 disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span>
                    {data.meta.page} / {data.meta.totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                    disabled={page === data.meta.totalPages}
                    className="rounded p-1 hover:bg-gray-100 disabled:opacity-30"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
