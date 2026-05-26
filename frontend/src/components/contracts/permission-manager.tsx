"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Shield,
  UserPlus,
  Trash2,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Permission {
  id: string;
  userId: string;
  userName: string;
  resourceType: string;
  resourceId: string;
  permission: string;
  grantedBy: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const RESOURCE_LABELS: Record<string, string> = {
  contract: "合同",
  clause_library: "条款库",
  template: "模板",
  report: "报告",
};

const PERMISSION_LABELS: Record<string, string> = {
  view: "查看",
  edit: "编辑",
  delete: "删除",
  share: "分享",
};

// ---------------------------------------------------------------------------
// PermissionManager
// ---------------------------------------------------------------------------

interface PermissionManagerProps {
  workspaceId: string;
  resourceType: string;
  resourceId: string;
  resourceName?: string;
}

export function PermissionManager({
  workspaceId,
  resourceType,
  resourceId,
  resourceName,
}: PermissionManagerProps) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [granting, setGranting] = useState(false);
  const [userId, setUserId] = useState("");
  const [permission, setPermission] = useState("view");
  const [showGrant, setShowGrant] = useState(false);

  const fetchPermissions = useCallback(async () => {
    const params = new URLSearchParams({ resourceType, resourceId });
    const res = await authFetch(
      `/api/workspaces/${workspaceId}/permissions?${params.toString()}`,
    );
    const json = await res.json();
    if (json.success) setPermissions(json.data || []);
  }, [workspaceId, resourceType, resourceId]);

  useEffect(() => {
    fetchPermissions().finally(() => setLoading(false));
  }, [fetchPermissions]);

  const handleGrant = async () => {
    if (!userId.trim()) { toast.error("请输入用户 ID"); return; }
    setGranting(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/permissions`, {
        method: "POST",
        body: JSON.stringify({ userId: userId.trim(), resourceType, resourceId, permission }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("权限已授予");
        setUserId("");
        fetchPermissions();
      } else {
        toast.error(json.error?.message || "授予失败");
      }
    } catch {
      toast.error("授予权限失败");
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (permId: string) => {
    await authFetch(`/api/workspaces/${workspaceId}/permissions/${permId}`, {
      method: "DELETE",
    });
    fetchPermissions();
    toast.success("权限已撤销");
  };

  if (loading) {
    return <Skeleton className="h-24 w-full rounded-lg" />;
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Shield className="h-4 w-4" />
          权限管理
          {resourceName && (
            <span className="text-xs text-gray-400 font-normal">- {resourceName}</span>
          )}
        </h4>
        <button
          onClick={() => setShowGrant(!showGrant)}
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          <UserPlus className="h-3.5 w-3.5" />
          授予权限
          <ChevronDown className={cn("h-3 w-3 transition-transform", showGrant && "rotate-180")} />
        </button>
      </div>

      {/* Grant Form */}
      {showGrant && (
        <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-3">
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="用户 ID"
            className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
          />
          <select
            value={permission}
            onChange={(e) => setPermission(e.target.value)}
            className="rounded-md border border-gray-200 px-2 py-1.5 text-sm"
          >
            {Object.entries(PERMISSION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <button
            onClick={handleGrant}
            disabled={granting || !userId.trim()}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {granting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "授予"}
          </button>
        </div>
      )}

      {/* Permission List */}
      {permissions.length > 0 ? (
        <div className="space-y-1">
          {permissions.map((perm) => (
            <div
              key={perm.id}
              className="flex items-center justify-between rounded px-3 py-1.5 text-xs hover:bg-gray-50"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-700">{perm.userName || perm.userId.slice(0, 8)}</span>
                <span className="text-gray-400">
                  {RESOURCE_LABELS[perm.resourceType] || perm.resourceType}
                </span>
                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  {PERMISSION_LABELS[perm.permission] || perm.permission}
                </span>
              </div>
              <button
                onClick={() => handleRevoke(perm.id)}
                className="rounded p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-gray-400">暂无额外权限</p>
      )}
    </div>
  );
}
