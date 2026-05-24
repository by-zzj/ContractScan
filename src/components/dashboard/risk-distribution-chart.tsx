"use client";

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { RISK_LEVEL_LABELS } from "@/lib/constants";

const COLORS: Record<string, string> = {
  high: "#ef4444",
  medium: "#f59e0b",
  low: "#22c55e",
  info: "#3b82f6",
};

interface DistItem {
  riskLevel: string;
  total: number;
}

export function RiskDistributionChart({ data }: { data: DistItem[] }) {
  const chartData = data
    .filter((d) => d.total > 0)
    .map((d) => ({
      name: RISK_LEVEL_LABELS[d.riskLevel] || d.riskLevel,
      value: d.total,
      color: COLORS[d.riskLevel] || "#94a3b8",
      riskLevel: d.riskLevel,
    }));

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-gray-400">
        暂无风险数据
      </div>
    );
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            strokeWidth={0}
          >
            {chartData.map((entry) => (
              <Cell key={entry.riskLevel} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: "0.75rem",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 6px -1px rgba(0,0,0,0.06)",
              fontSize: "0.875rem",
            }}
            formatter={(value, name) => [`${value} 条`, name]}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => (
              <span className="text-sm text-gray-600">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
