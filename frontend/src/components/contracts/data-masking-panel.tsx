"use client";

import { useState } from "react";
import { Shield, Eye, EyeOff, Loader2, AlertTriangle } from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { toast } from "sonner";

interface DataMaskingPanelProps {
  workspaceId: string;
  contractId: string;
  isMasked: boolean;
}

export function DataMaskingPanel({
  workspaceId,
  contractId,
  isMasked: initialMasked,
}: DataMaskingPanelProps) {
  const [isMasked, setIsMasked] = useState(initialMasked);
  const [loading, setLoading] = useState(false);
  const [piiCount, setPiiCount] = useState<number | null>(null);
  const [showPII, setShowPII] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    try {
      const endpoint = isMasked
        ? `/api/workspaces/${workspaceId}/contracts/${contractId}/mask/disable`
        : `/api/workspaces/${workspaceId}/contracts/${contractId}/mask`;

      const res = await authFetch(endpoint, { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setIsMasked(!isMasked);
        if (!isMasked && json.data?.piiClauseCount > 0) {
          setPiiCount(json.data.piiClauseCount);
          toast.success(`已启用数据脱敏，检测到 ${json.data.piiClauseCount} 条含敏感信息的条款`);
        } else if (isMasked) {
          toast.success("已取消数据脱敏");
        } else {
          toast.success("未检测到敏感信息");
        }
      } else {
        toast.error(json.error?.message || "操作失败");
      }
    } catch {
      toast.error("脱敏操作失败");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckPII = async () => {
    setLoading(true);
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/mask`,
      );
      const json = await res.json();
      if (json.success) {
        setPiiCount(json.data?.piiClauseCount || 0);
        setShowPII(true);
      }
    } catch {
      toast.error("检测失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Shield className="h-4 w-4" />
          数据脱敏
        </h4>
      </div>

      <p className="text-xs text-gray-500">
        启用后将自动检测并遮盖合同中的个人身份信息（电话、身份证号、邮箱、金额等）
      </p>

      <div className="flex items-center gap-2">
        <button
          onClick={handleToggle}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : isMasked ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          {isMasked ? "取消脱敏" : "启用脱敏"}
        </button>

        <button
          onClick={handleCheckPII}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          检测敏感信息
        </button>
      </div>

      {showPII && piiCount !== null && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs">
          {piiCount > 0 ? (
            <span className="text-amber-700">
              检测到 <strong>{piiCount}</strong> 条条款包含敏感信息（电话、身份证号、邮箱、金额等）
            </span>
          ) : (
            <span className="text-green-700">未检测到敏感信息</span>
          )}
        </div>
      )}
    </div>
  );
}
