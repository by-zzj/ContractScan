"use client";

import { useState, useEffect, useCallback } from "react";
import { ScrollText, Clock, User, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface AuditLog {
  id: string;
  workspaceId: string;
  actorId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: string;
  ipAddress: string;
  createdAt: string;
}

interface AuditLogViewerProps {
  workspaceId: string;
}

const ACTION_LABELS: Record<string, string> = {
  "user.registered": "用户注册",
  "user.login": "用户登录",
  "user.login.oauth": "OAuth 登录",
  "user.oauth_registered": "OAuth 注册",
  "user.logout": "用户登出",
  "contract.uploaded": "上传合同",
  "contract.analyzed": "分析合同",
  "contract.deleted": "删除合同",
  "contract.batch_deleted": "批量删除",
  "contract.batch_reanalyze": "批量重分析",
  "contract.masked": "启用脱敏",
  "contract.unmasked": "取消脱敏",
  "annotation.created": "创建标注",
  "annotation.deleted": "删除标注",
  "comment.created": "添加评论",
  "approval.requested": "请求审批",
  "approval.approved": "审批通过",
  "approval.rejected": "审批拒绝",
  "permission.granted": "授予权限",
  "permission.revoked": "撤销权限",
};

function formatAction(action: string): string {
  return ACTION_LABELS[action] || action;
}

export function AuditLogViewer({ workspaceId }: AuditLogViewerProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 30;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/audit-logs?page=${page}&pageSize=${pageSize}`,
      );
      const json = await res.json();
      if (json.success) {
        setLogs(json.data || []);
        setTotal(json.meta?.total || 0);
      }
    } finally {
      setLoading(false);
    }
  }, [workspaceId, page]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
        <ScrollText className="h-4 w-4" />
        操作日志
        <span className="text-xs font-normal text-gray-400">共 {total} 条</span>
      </h4>

      {loading ? (
        <Skeleton className="h-48 w-full rounded-lg" />
      ) : logs.length === 0 ? (
        <p className="text-xs text-gray-400 py-4 text-center">暂无操作日志</p>
      ) : (
        <div className="space-y-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 rounded px-3 py-2 text-xs hover:bg-gray-50"
            >
              <span className="mt-0.5 shrink-0">
                <User className="h-3.5 w-3.5 text-gray-400" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-700">{formatAction(log.action)}</p>
                {log.metadata && (
                  <p className="text-gray-400 truncate mt-0.5">{log.metadata}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0 text-gray-400">
                <Clock className="h-3 w-3" />
                <span>{new Date(log.createdAt).toLocaleString("zh-CN")}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded p-1 hover:bg-gray-100 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs text-gray-500">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="rounded p-1 hover:bg-gray-100 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
