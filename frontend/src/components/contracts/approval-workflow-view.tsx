"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  UserPlus,
  ChevronRight,
  Loader2,
  Ban,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ApprovalStep {
  id: string;
  stepOrder: number;
  approverId: string;
  approverName: string;
  status: "pending" | "approved" | "rejected" | "skipped";
  comment: string | null;
  decidedAt: string | null;
}

interface ApprovalProcess {
  id: string;
  contractId: string;
  workspaceId: string;
  createdBy: string;
  title: string;
  status: "pending" | "in_progress" | "approved" | "rejected" | "cancelled";
  steps: ApprovalStep[];
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Status config
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<string, { bg: string; text: string; icon: React.ReactNode; label: string }> = {
  pending: { bg: "bg-gray-50", text: "text-gray-500", icon: <Clock className="h-4 w-4" />, label: "待开始" },
  in_progress: { bg: "bg-blue-50", text: "text-blue-600", icon: <Clock className="h-4 w-4" />, label: "审批中" },
  approved: { bg: "bg-green-50", text: "text-green-600", icon: <CheckCircle2 className="h-4 w-4" />, label: "已通过" },
  rejected: { bg: "bg-red-50", text: "text-red-600", icon: <XCircle className="h-4 w-4" />, label: "已拒绝" },
  cancelled: { bg: "bg-gray-50", text: "text-gray-500", icon: <Ban className="h-4 w-4" />, label: "已取消" },
};

// ---------------------------------------------------------------------------
// ApprovalWorkflowView
// ---------------------------------------------------------------------------

interface ApprovalWorkflowViewProps {
  workspaceId: string;
  contractId: string;
}

export function ApprovalWorkflowView({ workspaceId, contractId }: ApprovalWorkflowViewProps) {
  const [processes, setProcesses] = useState<ApprovalProcess[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [steps, setSteps] = useState<Array<{ approverId: string }>>([{ approverId: "" }]);
  const [deciding, setDeciding] = useState<string | null>(null);
  const [comment, setComment] = useState("");

  const fetchProcesses = useCallback(() => {
    authFetch(
      `/api/workspaces/${workspaceId}/approval-processes?contractId=${contractId}`,
    )
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setProcesses(json.data || []);
      })
      .finally(() => setLoading(false));
  }, [workspaceId, contractId]);

  useEffect(() => { fetchProcesses(); }, [fetchProcesses]);

  // Create approval process
  const handleCreate = async () => {
    if (!title.trim()) { toast.error("请输入审批标题"); return; }
    setCreating(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/approval-processes`, {
        method: "POST",
        body: JSON.stringify({
          contractId,
          title: title.trim(),
          steps: steps.filter((s) => s.approverId),
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("审批流程已创建");
        setTitle("");
        setSteps([{ approverId: "" }]);
        fetchProcesses();
      } else {
        toast.error(json.error?.message || "创建失败");
      }
    } catch {
      toast.error("创建审批流程失败");
    } finally {
      setCreating(false);
    }
  };

  // Decide on step
  const handleDecide = async (processId: string, stepId: string, decision: "approved" | "rejected") => {
    setDeciding(stepId);
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/approval-processes/${processId}/steps/${stepId}/decide`,
        {
          method: "POST",
          body: JSON.stringify({ decision, comment }),
        },
      );
      const json = await res.json();
      if (json.success) {
        toast.success(decision === "approved" ? "已批准" : "已拒绝");
        setComment("");
        fetchProcesses();
      } else {
        toast.error(json.error?.message || "操作失败");
      }
    } catch {
      toast.error("操作失败");
    } finally {
      setDeciding(null);
    }
  };

  // Cancel process
  const handleCancel = async (processId: string) => {
    if (!confirm("确定要取消此审批流程吗？")) return;
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/approval-processes/${processId}/cancel`,
        { method: "POST" },
      );
      if (res.ok) {
        toast.success("审批已取消");
        fetchProcesses();
      }
    } catch {
      toast.error("取消失败");
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    );
  }

  const activeProcess = processes.find(
    (p) => p.status === "pending" || p.status === "in_progress",
  );

  return (
    <div className="space-y-6">
      {/* Active Process */}
      {activeProcess && (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {activeProcess.title}
              </h3>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium mt-1",
                  STATUS_CONFIG[activeProcess.status].bg,
                  STATUS_CONFIG[activeProcess.status].text,
                )}
              >
                {STATUS_CONFIG[activeProcess.status].icon}
                {STATUS_CONFIG[activeProcess.status].label}
              </span>
            </div>
            <button
              onClick={() => handleCancel(activeProcess.id)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              取消审批
            </button>
          </div>

          {/* Steps visualization */}
          <div className="flex items-center gap-0">
            {activeProcess.steps
              .sort((a, b) => a.stepOrder - b.stepOrder)
              .map((step, idx, arr) => (
                <div key={step.id} className="flex items-center gap-0 flex-1">
                  {/* Step Node */}
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full border-2",
                        step.status === "approved" && "border-green-500 bg-green-50 text-green-600",
                        step.status === "rejected" && "border-red-500 bg-red-50 text-red-600",
                        step.status === "pending" && "border-gray-200 bg-white text-gray-400",
                        step.status === "skipped" && "border-gray-200 bg-gray-50 text-gray-400",
                      )}
                    >
                      {step.status === "approved" && <CheckCircle2 className="h-5 w-5" />}
                      {step.status === "rejected" && <XCircle className="h-5 w-5" />}
                      {(step.status === "pending" || step.status === "skipped") && (
                        <span className="text-xs font-medium">{step.stepOrder}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-gray-700">
                      {step.approverName || "审批人"}
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {step.status === "approved" && "已批准"}
                      {step.status === "rejected" && "已拒绝"}
                      {step.status === "pending" && "待审批"}
                      {step.status === "skipped" && "已跳过"}
                    </p>
                    {step.comment && (
                      <p className="mt-0.5 text-[10px] text-gray-500 max-w-[100px] truncate">
                        {step.comment}
                      </p>
                    )}
                  </div>
                  {/* Connector */}
                  {idx < arr.length - 1 && (
                    <div
                      className={cn(
                        "h-0.5 w-8 -mt-8",
                        step.status === "approved" ? "bg-green-300" : "bg-gray-200",
                      )}
                    />
                  )}
                </div>
              ))}
          </div>

          {/* Decision Input */}
          {activeProcess.status === "in_progress" && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="审批意见（可选）..."
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary mb-2"
              />
              <div className="flex items-center gap-2">
                {activeProcess.steps
                  .filter((s) => s.status === "pending")
                  .slice(0, 1)
                  .map((step) => (
                    <div key={step.id} className="flex items-center gap-2">
                      <button
                        onClick={() => handleDecide(activeProcess.id, step.id, "approved")}
                        disabled={deciding === step.id}
                        className="inline-flex items-center gap-1.5 rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
                      >
                        {deciding === step.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        批准
                      </button>
                      <button
                        onClick={() => handleDecide(activeProcess.id, step.id, "rejected")}
                        disabled={deciding === step.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                      >
                        <XCircle className="h-4 w-4" />
                        拒绝
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create New Process */}
      {!activeProcess && (
        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 p-6">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-4">
            <Send className="h-4 w-4" />
            发起审批
          </h4>
          <div className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="审批标题，如：合同条款最终确认"
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="text-xs text-gray-400 w-16">第 {idx + 1} 步</span>
                <input
                  type="text"
                  value={step.approverId}
                  onChange={(e) => {
                    const next = [...steps];
                    next[idx] = { approverId: e.target.value };
                    setSteps(next);
                  }}
                  placeholder="审批人 ID"
                  className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {steps.length > 1 && (
                  <button
                    onClick={() => setSteps(steps.filter((_, i) => i !== idx))}
                    className="text-xs text-red-500 hover:underline"
                  >
                    移除
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={() => setSteps([...steps, { approverId: "" }])}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <UserPlus className="h-3.5 w-3.5" />
              添加审批步骤
            </button>
            <button
              onClick={handleCreate}
              disabled={creating || !title.trim()}
              className="mt-3 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 transition-colors"
            >
              {creating ? "创建中..." : "发起审批"}
            </button>
          </div>
        </div>
      )}

      {/* History */}
      {processes.filter((p) => p.status !== "pending" && p.status !== "in_progress").length >
        0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">审批历史</h4>
          <div className="space-y-2">
            {processes
              .filter((p) => p.status !== "pending" && p.status !== "in_progress")
              .map((p) => {
                const config = STATUS_CONFIG[p.status];
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 bg-white px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", config.bg, config.text)}>
                        {config.icon}
                        {config.label}
                      </span>
                      <span className="text-sm text-gray-700">{p.title}</span>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(p.createdAt).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
