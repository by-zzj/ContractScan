"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  BarChart3,
  PieChart,
  Activity,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CLAUSE_CATEGORY_LABELS } from "@/lib/constants";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface RiskTrendPoint {
  month: string;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  infoCount: number;
}

interface CategoryDistribution {
  category: string;
  count: number;
}

interface RiskScoreTrendPoint {
  month: string;
  avgRiskScore: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COLORS = {
  high: "#DC2626",
  medium: "#D97706",
  low: "#059669",
  info: "#2563EB",
};

// ---------------------------------------------------------------------------
// RiskTrendsView
// ---------------------------------------------------------------------------

interface RiskTrendsViewProps {
  workspaceId: string;
}

export function RiskTrendsView({ workspaceId }: RiskTrendsViewProps) {
  const [riskTrends, setRiskTrends] = useState<RiskTrendPoint[]>([]);
  const [categoryDist, setCategoryDist] = useState<CategoryDistribution[]>([]);
  const [scoreTrend, setScoreTrend] = useState<RiskScoreTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState(6);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [trendRes, catRes, scoreRes] = await Promise.all([
        authFetch(`/api/workspaces/${workspaceId}/dashboard/risk-trends?months=${months}`).then(r => r.json()),
        authFetch(`/api/workspaces/${workspaceId}/dashboard/category-distribution`).then(r => r.json()),
        authFetch(`/api/workspaces/${workspaceId}/dashboard/risk-score-trend?months=${months}`).then(r => r.json()),
      ]);
      if (trendRes.success) setRiskTrends(trendRes.data || []);
      if (catRes.success) setCategoryDist(catRes.data || []);
      if (scoreRes.success) setScoreTrend(scoreRes.data || []);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, months]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  const hasData = riskTrends.length > 0 || categoryDist.length > 0 || scoreTrend.length > 0;
  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
        <Activity className="h-12 w-12 mb-3" />
        <p className="text-sm">暂无风险数据，上传并分析合同后将在此展示趋势</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">风险趋势</h3>
        </div>
        <select
          value={months}
          onChange={(e) => setMonths(Number(e.target.value))}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm"
        >
          <option value="3">最近 3 个月</option>
          <option value="6">最近 6 个月</option>
          <option value="12">最近 12 个月</option>
        </select>
      </div>

      {/* Risk Score Trend Line */}
      {scoreTrend.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-4">
            <Activity className="h-4 w-4" />
            平均风险评分趋势
          </h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={scoreTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{ borderRadius: "8px", border: "1px solid #E5E7EB" }}
                formatter={(value) => [`${Number(value).toFixed(1)}`, "平均风险评分"]}
              />
              <Line
                type="monotone"
                dataKey="avgRiskScore"
                stroke="#6366F1"
                strokeWidth={2}
                dot={{ fill: "#6366F1", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Risk Level Stacked Bar */}
      {riskTrends.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-4">
            <BarChart3 className="h-4 w-4" />
            风险等级月度分布
          </h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={riskTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{ borderRadius: "8px", border: "1px solid #E5E7EB" }}
              />
              <Legend />
              <Bar dataKey="highCount" name="高风险" stackId="a" fill={COLORS.high} />
              <Bar dataKey="mediumCount" name="中风险" stackId="a" fill={COLORS.medium} />
              <Bar dataKey="lowCount" name="低风险" stackId="a" fill={COLORS.low} />
              <Bar dataKey="infoCount" name="提示" stackId="a" fill={COLORS.info} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Category Distribution Pie */}
      {categoryDist.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-4">
            <PieChart className="h-4 w-4" />
            条款分类分布
          </h4>
          <ResponsiveContainer width="100%" height={350}>
            <RPieChart>
              <Pie
                data={categoryDist}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={120}
                paddingAngle={2}
                dataKey="count"
                nameKey="category"
                label={(entry) => {
                  const d = entry as unknown as CategoryDistribution;
                  return `${CLAUSE_CATEGORY_LABELS[d.category] || d.category} (${d.count})`;
                }}
                labelLine={{ stroke: "#9CA3AF", strokeWidth: 1 }}
              >
                {categoryDist.map((entry, idx) => (
                  <Cell
                    key={entry.category}
                    fill={Object.values(COLORS)[idx % Object.keys(COLORS).length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: "8px", border: "1px solid #E5E7EB" }}
                formatter={(value, name) => [
                  `${value} 条`,
                  CLAUSE_CATEGORY_LABELS[String(name)] || String(name),
                ]}
              />
            </RPieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
