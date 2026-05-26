"use client";

import { useState } from "react";
import {
  Layers,
  Trash2,
  RefreshCw,
  Loader2,
  CheckSquare,
  Square,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface BatchOperationsPanelProps {
  workspaceId: string;
  contractIds: string[];
  contractNames: string[];
  onComplete?: () => void;
}

// ---------------------------------------------------------------------------
// BatchOperationsPanel
// ---------------------------------------------------------------------------

export function BatchOperationsPanel({
  workspaceId,
  contractIds,
  contractNames,
  onComplete,
}: BatchOperationsPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [processing, setProcessing] = useState(false);

  const toggleSelectAll = () => {
    if (selectedIds.size === contractIds.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contractIds));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleBatch = async (operation: string) => {
    if (selectedIds.size === 0) { toast.error("请先选择合同"); return; }
    const label = operation === "delete" ? "删除" : "重新分析";
    if (!confirm(`确定要对 ${selectedIds.size} 个合同执行${label}操作？`)) return;

    setProcessing(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/batch`, {
        method: "POST",
        body: JSON.stringify({
          contractIds: Array.from(selectedIds),
          operation,
        }),
      });
      const json = await res.json();
      if (json.success) {
        const data = json.data;
        toast.success(`${label}完成：成功 ${data.successCount}，失败 ${data.failCount}`);
        setSelectedIds(new Set());
        onComplete?.();
      } else {
        toast.error(json.error?.message || "批量操作失败");
      }
    } catch {
      toast.error("批量操作失败");
    } finally {
      setProcessing(false);
    }
  };

  if (contractIds.length === 0) return null;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-3">
      {/* Selection header */}
      <div className="flex items-center justify-between">
        <button
          onClick={toggleSelectAll}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700"
        >
          {selectedIds.size === contractIds.length ? (
            <CheckSquare className="h-4 w-4 text-primary" />
          ) : (
            <Square className="h-4 w-4" />
          )}
          {selectedIds.size > 0
            ? `已选 ${selectedIds.size} / ${contractIds.length}`
            : "全选"}
        </button>
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleBatch("delete")}
              disabled={processing}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {processing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              删除
            </button>
            <button
              onClick={() => handleBatch("reanalyze")}
              disabled={processing}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {processing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              重新分析
            </button>
          </div>
        )}
      </div>

      {/* Contract checkboxes (compact) */}
      <div className="max-h-32 overflow-y-auto space-y-1">
        {contractIds.map((id, idx) => (
          <button
            key={id}
            onClick={() => toggleSelect(id)}
            className={cn(
              "flex items-center gap-2 w-full rounded px-2 py-1 text-xs text-left transition-colors",
              selectedIds.has(id)
                ? "bg-primary/5 text-primary"
                : "text-gray-600 hover:bg-gray-50",
            )}
          >
            {selectedIds.has(id) ? (
              <CheckSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
            ) : (
              <Square className="h-3.5 w-3.5 shrink-0 text-gray-300" />
            )}
            <span className="truncate">{contractNames[idx] || id.slice(0, 8)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
