"use client";

import { useState, useEffect, useCallback } from "react";
import { BarChart3, TrendingUp, Calendar, Activity } from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";

interface UsageStats {
  monthlyUsage: number;
  weeklyUsage: number;
  todayUsage: number;
  totalUsage: number;
}

interface UsageStatsPanelProps {
  workspaceId: string;
  monthlyLimit: number;
}

export function UsageStatsPanel({ workspaceId, monthlyLimit }: UsageStatsPanelProps) {
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await authFetch(`/api/usage/stats?workspaceId=${workspaceId}`);
      const json = await res.json();
      if (json.success) setStats(json.data);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  if (loading) return <Skeleton className="h-32 w-full rounded-lg" />;
  if (!stats) return null;

  const usagePercent = Math.min(100, Math.round((stats.monthlyUsage / monthlyLimit) * 100));

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
        <BarChart3 className="h-4 w-4" />
        用量统计
      </h4>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-500">本月用量</span>
          <span className="font-medium text-gray-700">
            {stats.monthlyUsage} / {monthlyLimit}
          </span>
        </div>
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${usagePercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg bg-gray-50 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] text-gray-400 mb-1">
            <Calendar className="h-3 w-3" />
            今日
          </div>
          <p className="text-lg font-bold text-gray-900">{stats.todayUsage}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] text-gray-400 mb-1">
            <TrendingUp className="h-3 w-3" />
            本周
          </div>
          <p className="text-lg font-bold text-gray-900">{stats.weeklyUsage}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] text-gray-400 mb-1">
            <Activity className="h-3 w-3" />
            总计
          </div>
          <p className="text-lg font-bold text-gray-900">{stats.totalUsage}</p>
        </div>
      </div>
    </div>
  );
}
