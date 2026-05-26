"use client";

import { useState, useEffect } from "react";
import { Activity, FileText, UserPlus, CreditCard, Settings, AlertTriangle } from "lucide-react";
import { authFetch } from "@/lib/api/client";

interface ActivityEntry {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actorName: string | null;
}

const actionLabels: Record<string, string> = {
  "contract.upload": "上传了合同",
  "contract.analyze": "分析了合同",
  "contract.complete": "完成了合同分析",
  "contract.delete": "删除了合同",
  "member.invite": "邀请了成员",
  "member.join": "加入了工作区",
  "member.leave": "离开了工作区",
  "member.role_change": "更改了成员角色",
  "subscription.change": "更改了订阅计划",
  "subscription.cancel": "取消了订阅",
};

const resourceIcons: Record<string, React.ReactNode> = {
  contract: <FileText className="h-4 w-4 text-blue-500" />,
  member: <UserPlus className="h-4 w-4 text-green-500" />,
  subscription: <CreditCard className="h-4 w-4 text-purple-500" />,
  workspace: <Settings className="h-4 w-4 text-gray-500" />,
};

export function ActivityFeed({ workspaceId }: { workspaceId: string }) {
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch(`/api/workspaces/${workspaceId}/dashboard/audit-logs?size=20`)
      .then((r) => r.json())
      .then((json) => setActivities(json.data || []))
      .finally(() => setLoading(false));
  }, [workspaceId]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse flex gap-3">
            <div className="h-8 w-8 rounded-full bg-gray-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 rounded bg-gray-100" />
              <div className="h-2 w-1/3 rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <Activity className="h-8 w-8 text-gray-300" />
        <p className="mt-2 text-sm text-gray-500">暂无活动记录</p>
        <p className="text-xs text-gray-400">工作区的操作记录将显示在这里</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {activities.map((entry) => {
        const label = actionLabels[entry.action] || entry.action;
        const contractName =
          entry.metadata && typeof entry.metadata === "object" && "contractName" in entry.metadata
            ? String(entry.metadata.contractName)
            : null;

        return (
          <div key={entry.id} className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-gray-50 transition-colors">
            <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
              {resourceIcons[entry.resourceType] || (
                <AlertTriangle className="h-4 w-4 text-gray-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-700">
                <span className="font-medium">{entry.actorName || "用户"}</span>{" "}
                {label}
                {contractName && (
                  <span className="ml-1 text-gray-500">&ldquo;{contractName}&rdquo;</span>
                )}
              </p>
              <p className="text-xs text-gray-400">
                {new Date(entry.createdAt).toLocaleString("zh-CN")}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
