"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Flag,
  AlertTriangle,
  Plus,
  Trash2,
  Loader2,
  ChevronDown,
  User,
  Bell,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ObligationType =
  | "payment"
  | "delivery"
  | "renewal"
  | "termination"
  | "milestone"
  | "general";

type ObligationStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "overdue"
  | "waived";

type ObligationPriority = "high" | "medium" | "low";

interface Obligation {
  id: string;
  contractId: string;
  workspaceId: string;
  clauseId: string | null;
  title: string;
  description: string | null;
  obligationType: ObligationType;
  dueDate: string | null;
  completedAt: string | null;
  status: ObligationStatus;
  priority: ObligationPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  reminderDays: number;
  lastRemindedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ObligationStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  waived: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const OBLIGATION_TYPE_LABELS: Record<string, string> = {
  payment: "付款",
  delivery: "交付",
  renewal: "续约",
  termination: "终止",
  milestone: "里程碑",
  general: "通用",
};

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "bg-gray-50", text: "text-gray-600", label: "待处理" },
  in_progress: { bg: "bg-blue-50", text: "text-blue-600", label: "进行中" },
  completed: { bg: "bg-green-50", text: "text-green-600", label: "已完成" },
  overdue: { bg: "bg-red-50", text: "text-red-600", label: "已逾期" },
  waived: { bg: "bg-amber-50", text: "text-amber-600", label: "已豁免" },
};

const PRIORITY_CONFIG: Record<string, { dot: string; label: string }> = {
  high: { dot: "bg-red-500", label: "高" },
  medium: { dot: "bg-amber-500", label: "中" },
  low: { dot: "bg-gray-400", label: "低" },
};

// ---------------------------------------------------------------------------
// ObligationTrackerView
// ---------------------------------------------------------------------------

interface ObligationTrackerViewProps {
  workspaceId: string;
  contractId: string;
}

export function ObligationTrackerView({ workspaceId, contractId }: ObligationTrackerViewProps) {
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [stats, setStats] = useState<ObligationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Create form
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newType, setNewType] = useState<ObligationType>("general");
  const [newDueDate, setNewDueDate] = useState("");
  const [newPriority, setNewPriority] = useState<ObligationPriority>("medium");
  const [newReminderDays, setNewReminderDays] = useState(7);

  // Status update
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchObligations = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("contractId", contractId);

    const res = await authFetch(
      `/api/workspaces/${workspaceId}/obligations?${params.toString()}`,
    );
    const json = await res.json();
    if (json.success) setObligations(json.data || []);
  }, [workspaceId, contractId]);

  const fetchStats = useCallback(async () => {
    const res = await authFetch(
      `/api/workspaces/${workspaceId}/obligations/stats`,
    );
    const json = await res.json();
    if (json.success) setStats(json.data);
  }, [workspaceId]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchObligations(), fetchStats()]).finally(() => setLoading(false));
  }, [fetchObligations, fetchStats]);

  // Create obligation
  const handleCreate = async () => {
    if (!newTitle.trim()) { toast.error("请填写义务标题"); return; }
    setCreating(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/obligations`, {
        method: "POST",
        body: JSON.stringify({
          contractId,
          title: newTitle.trim(),
          description: newDescription.trim() || null,
          obligationType: newType,
          dueDate: newDueDate || null,
          priority: newPriority,
          reminderDays: newReminderDays,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("合同义务已添加");
        setNewTitle("");
        setNewDescription("");
        setNewDueDate("");
        setShowCreate(false);
        fetchObligations();
        fetchStats();
      } else {
        toast.error(json.error?.message || "添加失败");
      }
    } catch {
      toast.error("添加义务失败");
    } finally {
      setCreating(false);
    }
  };

  // Update status
  const handleStatusUpdate = async (id: string, status: string) => {
    setUpdating(id);
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/obligations/${id}/status`,
        {
          method: "PUT",
          body: JSON.stringify({ status }),
        },
      );
      const json = await res.json();
      if (json.success) {
        toast.success("状态已更新");
        fetchObligations();
        fetchStats();
      } else {
        toast.error(json.error?.message || "更新失败");
      }
    } catch {
      toast.error("更新状态失败");
    } finally {
      setUpdating(null);
    }
  };

  // Delete obligation
  const handleDelete = async (id: string) => {
    if (!confirm("确定删除此义务？")) return;
    await authFetch(`/api/workspaces/${workspaceId}/obligations/${id}`, {
      method: "DELETE",
    });
    fetchObligations();
    fetchStats();
    toast.success("已删除");
  };

  const filtered = statusFilter
    ? obligations.filter((o) => o.status === statusFilter)
    : obligations;

  const upcoming = obligations.filter(
    (o) => o.status === "pending" || o.status === "in_progress",
  ).sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Bar */}
      {stats && (
        <div className="grid grid-cols-5 gap-2">
          {([
            { key: "total", label: "全部", color: "text-gray-900" },
            { key: "pending", label: "待处理", color: "text-gray-600" },
            { key: "inProgress", label: "进行中", color: "text-blue-600" },
            { key: "completed", label: "已完成", color: "text-green-600" },
            { key: "overdue", label: "已逾期", color: "text-red-600" },
          ] as const).map(({ key, label, color }) => (
            <div
              key={key}
              onClick={() => setStatusFilter(statusFilter === key ? "" : key)}
              className={cn(
                "rounded-lg border bg-white px-3 py-2 text-center cursor-pointer transition-colors",
                statusFilter === key
                  ? "border-primary/50 bg-primary/5"
                  : "border-gray-100 hover:border-gray-200",
              )}
            >
              <p className={cn("text-lg font-bold", color)}>
                {stats[key as keyof ObligationStats]}
              </p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Create Button */}
      <button
        onClick={() => setShowCreate(!showCreate)}
        className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-gray-300 px-3 py-1.5 text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors"
      >
        <Plus className="h-4 w-4" />
        添加合同义务
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showCreate && "rotate-180")} />
      </button>

      {/* Create Form */}
      {showCreate && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="义务标题，如：2026年Q2付款"
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <textarea
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="描述（可选）"
            rows={2}
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <div className="flex gap-2">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as ObligationType)}
              className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm"
            >
              {Object.entries(OBLIGATION_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as ObligationPriority)}
              className="rounded-md border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="high">高优先级</option>
              <option value="medium">中优先级</option>
              <option value="low">低优先级</option>
            </select>
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-xs text-gray-400 mb-1 block">到期日</label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div className="w-32">
              <label className="text-xs text-gray-400 mb-1 block">提前提醒 (天)</label>
              <input
                type="number"
                value={newReminderDays}
                onChange={(e) => setNewReminderDays(Number(e.target.value))}
                min={1}
                max={90}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              disabled={creating || !newTitle.trim()}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {creating ? "保存中..." : "添加义务"}
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="rounded-md border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Upcoming Due */}
      {upcoming.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-amber-700 mb-3">
            <Bell className="h-4 w-4" />
            即将到期
          </h4>
          <div className="space-y-2">
            {upcoming.slice(0, 3).map((ob) => (
              <div
                key={ob.id}
                className="flex items-center justify-between rounded bg-white/80 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", PRIORITY_CONFIG[ob.priority].dot)} />
                  <span className="font-medium text-gray-800">{ob.title}</span>
                  {ob.dueDate && (
                    <span className="text-xs text-amber-600">
                      {new Date(ob.dueDate).toLocaleDateString("zh-CN")}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleStatusUpdate(ob.id, "completed")}
                    disabled={updating === ob.id}
                    className="rounded p-1 text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Obligation List */}
      <div className="space-y-2">
        {filtered.map((ob) => {
          const s = STATUS_CONFIG[ob.status];
          const isOverdue = ob.status === "pending" && ob.dueDate && new Date(ob.dueDate) < new Date();

          return (
            <div
              key={ob.id}
              className={cn(
                "rounded-lg border bg-white p-4 transition-colors",
                isOverdue ? "border-red-200" : "border-gray-100 hover:border-gray-200",
              )}
            >
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-medium text-sm text-gray-900">{ob.title}</h4>
                    <span className={cn(
                      "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium",
                      s.bg,
                      s.text,
                    )}>
                      {s.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                      <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_CONFIG[ob.priority].dot)} />
                      {PRIORITY_CONFIG[ob.priority].label}
                    </span>
                  </div>
                  {ob.description && (
                    <p className="text-xs text-gray-500 line-clamp-2">{ob.description}</p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {ob.dueDate
                        ? new Date(ob.dueDate).toLocaleDateString("zh-CN")
                        : "无截止日"}
                      {isOverdue && (
                        <span className="text-red-500 font-medium">(已逾期)</span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flag className="h-3 w-3" />
                      {OBLIGATION_TYPE_LABELS[ob.obligationType] || ob.obligationType}
                    </span>
                    {ob.assigneeName && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {ob.assigneeName}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Bell className="h-3 w-3" />
                      提前 {ob.reminderDays} 天提醒
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0 ml-3">
                  {(ob.status === "pending" || ob.status === "in_progress") && (
                    <>
                      <button
                        onClick={() => handleStatusUpdate(ob.id, "completed")}
                        disabled={updating === ob.id}
                        className="rounded p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"
                        title="标记完成"
                      >
                        {updating === ob.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(ob.id, "waived")}
                        disabled={updating === ob.id}
                        className="rounded p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                        title="豁免"
                      >
                        <AlertTriangle className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleDelete(ob.id)}
                    className="rounded p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center py-8 text-gray-400">
            <Calendar className="h-10 w-10 mb-2" />
            <p className="text-sm">
              {statusFilter ? "无匹配的义务" : "暂无合同义务，添加需要跟踪的义务项"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
