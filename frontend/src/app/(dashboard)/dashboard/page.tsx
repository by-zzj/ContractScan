"use client";

import Link from "next/link";
import { FileText, ShieldAlert, Clock, Users, Upload, ArrowRight, ChevronRight, TrendingUp, PieChart, BarChart3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CONTRACT_STATUS_LABELS } from "@/lib/constants";
import { RiskTrendChart } from "@/components/dashboard/risk-trend-chart";
import { RiskDistributionChart } from "@/components/dashboard/risk-distribution-chart";
import { CategoryBreakdownChart } from "@/components/dashboard/category-breakdown-chart";
import { OnboardingChecklist } from "@/components/onboarding/onboarding-checklist";
import { ErrorState } from "@/components/shared/error-state";
import { authFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";

interface RecentContract {
  id: string;
  fileName: string;
  status: string;
  overallRiskScore: number | null;
  highRiskCount: number | null;
  fileSize: number;
  createdAt: string;
}

interface DashboardStats {
  totalContracts: number;
  highRiskClauses: number;
  pendingContracts: number;
  memberCount: number;
  recentContracts: RecentContract[];
}

interface AnalyticsData {
  monthlyTrend: { month: string; total: number }[];
  riskDistribution: { riskLevel: string; total: number }[];
  categoryBreakdown: { category: string; total: number }[];
  riskScoreHistory: { fileName: string; overallRiskScore: number; createdAt: string }[];
}

const statCards = [
  { key: "totalContracts" as const, label: "合同总数", icon: FileText, color: "text-blue-600", bg: "bg-blue-50" },
  { key: "highRiskClauses" as const, label: "高风险条款", icon: ShieldAlert, color: "text-red-600", bg: "bg-red-50" },
  { key: "pendingContracts" as const, label: "待处理", icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
  { key: "memberCount" as const, label: "团队成员", icon: Users, color: "text-purple-600", bg: "bg-purple-50" },
];

const statusStyles: Record<string, string> = {
  uploading: "bg-gray-100 text-gray-700",
  pending: "bg-amber-100 text-amber-700",
  analyzing: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DashboardPage() {
  // First, get the user's workspace
  const { data: wsData, isLoading: wsLoading } = useQuery<{ data: { id: string }[] }>({
    queryKey: ["user-workspaces"],
    queryFn: async () => {
      const res = await authFetch("/api/workspaces");
      if (!res.ok) throw new Error("加载工作区失败");
      return res.json();
    },
    staleTime: 300_000,
  });

  const workspaceId = wsData?.data?.[0]?.id;

  const { data, isLoading, isError, refetch } = useQuery<{ data: DashboardStats }>({
    queryKey: ["dashboard-stats", workspaceId],
    queryFn: async () => {
      const res = await authFetch(`/api/workspaces/${workspaceId}/dashboard/stats`);
      if (!res.ok) throw new Error("加载统计数据失败");
      return res.json();
    },
    enabled: !!workspaceId,
    staleTime: 60_000,
  });

  const { data: analyticsData, isLoading: analyticsLoading, isError: analyticsError, refetch: refetchAnalytics } = useQuery<{ data: AnalyticsData }>({
    queryKey: ["dashboard-analytics", workspaceId],
    queryFn: async () => {
      const [rdRes] = await Promise.all([
        authFetch(`/api/workspaces/${workspaceId}/dashboard/risk-distribution`),
      ]);
      if (!rdRes.ok) throw new Error("加载分析数据失败");
      const rd = await rdRes.json();
      const dist = rd.data as { high: number; medium: number; low: number; info: number };
      return {
        data: {
          monthlyTrend: [],
          riskDistribution: [
            { riskLevel: "HIGH", total: dist.high },
            { riskLevel: "MEDIUM", total: dist.medium },
            { riskLevel: "LOW", total: dist.low },
            { riskLevel: "INFO", total: dist.info },
          ].filter((d) => d.total > 0),
          categoryBreakdown: [],
          riskScoreHistory: [],
        } as AnalyticsData,
      };
    },
    enabled: !!workspaceId,
    staleTime: 120_000,
  });

  const stats = data?.data;
  const analytics = analyticsData?.data;
  const hasAnalytics = analytics && analytics.riskDistribution.length > 0;

  return (
    <div className="animate-fade-up">
      <h2 className="text-2xl font-bold text-gray-900">工作台</h2>
      <p className="mt-1 text-gray-500">欢迎回来，这里是您的合同概览。</p>

      {/* Error state — stats query is critical for page rendering */}
      {isError && (
        <div className="mt-6">
          <ErrorState
            title="加载失败"
            message="无法加载工作台数据，请检查网络连接后重试"
            onRetry={() => refetch()}
            retryLabel="重试"
          />
        </div>
      )}

      {/* Stat Cards */}
      {!isError && (
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ key, label, icon: Icon, color, bg }) => (
          <div
            key={key}
            className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${bg}`}>
                <Icon className={`h-6 w-6 ${color}`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                {isLoading || wsLoading ? (
                  <Skeleton className="mt-1 h-8 w-16" />
                ) : (
                  <p className="text-3xl font-semibold text-gray-900">
                    {stats ? stats[key] : 0}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Analytics Charts */}
      {analyticsLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      ) : hasAnalytics ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              <h3 className="text-sm font-semibold text-gray-700">月度趋势</h3>
            </div>
            <RiskTrendChart data={analytics?.monthlyTrend || []} />
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="h-4 w-4 text-purple-500" />
              <h3 className="text-sm font-semibold text-gray-700">风险分布</h3>
            </div>
            <RiskDistributionChart data={analytics?.riskDistribution || []} />
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="h-4 w-4 text-emerald-500" />
              <h3 className="text-sm font-semibold text-gray-700">条款分类</h3>
            </div>
            <CategoryBreakdownChart data={analytics?.categoryBreakdown || []} />
          </div>
        </div>
      ) : null}

      {/* Onboarding — first-time user */}
      {!isLoading && !wsLoading && stats && stats.totalContracts === 0 && (
        <div className="mt-8">
          <OnboardingChecklist />
        </div>
      )}

      {/* Recent Contracts */}
      {!isLoading && !wsLoading && stats && stats.recentContracts.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">最近合同</h3>
            <Link
              href="/contracts"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-hover"
            >
              查看全部 <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white">
            {stats.recentContracts.map((c, i) => (
              <Link
                key={c.id}
                href={`/contracts/${c.id}`}
                className={cn(
                  "flex items-center justify-between px-6 py-3 hover:bg-gray-50 transition-colors",
                  i !== stats.recentContracts.length - 1 && "border-b border-gray-100",
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-5 w-5 shrink-0 text-gray-400" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{c.fileName}</p>
                    <p className="text-xs text-gray-500">{formatSize(c.fileSize)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {c.overallRiskScore != null && (
                    <span className="text-sm font-medium text-gray-900">{c.overallRiskScore} 分</span>
                  )}
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", statusStyles[c.status] || statusStyles.pending)}>
                    {CONTRACT_STATUS_LABELS[c.status] || c.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Quick Links — returning user */}
      {!wsLoading && stats && stats.totalContracts > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/upload"
            className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 hover:border-primary/30 hover:shadow-sm transition-all"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
              <Upload className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">上传新合同</p>
              <p className="text-sm text-gray-500">分析新的合同文件</p>
            </div>
          </Link>
          <Link
            href="/contracts"
            className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 hover:border-primary/30 hover:shadow-sm transition-all"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50">
              <FileText className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">查看所有合同</p>
              <p className="text-sm text-gray-500">浏览已分析的合同</p>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
