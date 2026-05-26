"use client";

import { useState, useEffect } from "react";
import { Building2, Users, BarChart3, FileText, Activity, Calendar, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { Badge } from "@/components/ui/badge";
import { InviteDialog } from "@/components/workspace/invite-dialog";
import { ActivityFeed } from "@/components/workspace/activity-feed";
import { authFetch } from "@/lib/api/client";

interface Member {
  id: string;
  userId: string;
  role: string;
  joinedAt: string;
  fullName: string | null;
  avatarUrl: string | null;
}

interface WorkspaceStats {
  totalContracts: number;
  contractsThisMonth: number;
  analysesThisMonth: number;
  totalAnalyses: number;
  storageBytes: number;
}

interface Workspace {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

const roleLabels: Record<string, string> = {
  owner: "拥有者",
  admin: "管理员",
  member: "成员",
};

const roleStyles: Record<string, string> = {
  owner: "bg-purple-100 text-purple-700",
  admin: "bg-blue-100 text-blue-700",
  member: "bg-gray-100 text-gray-700",
};

export default function WorkspacePage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const wsRes = await authFetch("/api/workspaces");
        const wsJson = await wsRes.json();
        const workspaces: Workspace[] = wsJson.data || [];
        if (workspaces.length === 0) throw new Error("没有可用的工作区");
        const ws = workspaces[0];
        setWorkspace(ws);

        const [membersRes, statsRes] = await Promise.all([
          authFetch(`/api/workspaces/${ws.id}/members`),
          authFetch(`/api/workspaces/${ws.id}/dashboard/stats/usage`),
        ]);
        const membersJson = await membersRes.json();
        const statsJson = await statsRes.json();

        setMembers(membersJson.data || []);
        setStats(statsJson.data || null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="animate-fade-up space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-lg" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <ErrorState
        title="加载失败"
        message={error || "无法加载工作区信息"}
        onRetry={() => window.location.reload()}
        retryLabel="重试"
      />
    );
  }

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{workspace.name}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
            <Building2 className="h-4 w-4" />
            {workspace.slug}
            <span className="text-gray-300">·</span>
            <Calendar className="h-4 w-4" />
            {new Date(workspace.createdAt).toLocaleDateString("zh-CN")} 创建
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">合同总数</p>
              <p className="text-2xl font-semibold text-gray-900">{stats?.totalContracts ?? 0}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50">
              <Activity className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">本月分析</p>
              <p className="text-2xl font-semibold text-gray-900">{stats?.analysesThisMonth ?? 0}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
              <BarChart3 className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">本月合同</p>
              <p className="text-2xl font-semibold text-gray-900">{stats?.contractsThisMonth ?? 0}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50">
              <Users className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">团队成员</p>
              <p className="text-2xl font-semibold text-gray-900">{members.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Members */}
      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">团队成员</h3>
          <button
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" /> 邀请
          </button>
        </div>
        <div className="divide-y divide-gray-100">
          {members.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-gray-500">暂无成员</p>
          ) : (
            members.map((m) => (
              <div key={m.id} className="flex items-center justify-between px-6 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
                    {(m.fullName || "U").slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{m.fullName || "未知用户"}</p>
                    <p className="text-xs text-gray-500">
                      加入于 {new Date(m.joinedAt).toLocaleDateString("zh-CN")}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className={roleStyles[m.role] || roleStyles.member}>
                  {roleLabels[m.role] || m.role}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>

      <InviteDialog
        workspaceId={workspace.id}
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
      />

      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-6 py-4">
          <h3 className="font-semibold text-gray-900">最近活动</h3>
        </div>
        <div className="px-6 py-4">
          <ActivityFeed workspaceId={workspace.id} />
        </div>
      </div>
    </div>
  );
}
