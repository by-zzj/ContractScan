"use client";

import { useState, useEffect, useCallback } from "react";
import { GitCompare, ArrowLeftRight, Clock, FileText, ChevronRight } from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface VersionInfo {
  version: number;
  fileName: string;
  createdAt: string;
}

interface ClauseDiff {
  clauseText1: string;
  clauseText2: string;
  riskLevel1: string;
  riskLevel2: string;
  category: string;
  changeType: "added" | "removed" | "modified" | "unchanged";
}

interface VersionDiff {
  contractId: string;
  version1: VersionInfo;
  version2: VersionInfo;
  clauseDiffs: ClauseDiff[];
}

interface VersionEntry {
  contractId: string;
  version: number;
  fileName: string;
  versionNote: string;
  changeSummary: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

const RISK_COLORS: Record<string, string> = {
  high: "#DC2626",
  medium: "#D97706",
  low: "#059669",
  info: "#2563EB",
};

const CHANGE_COLORS = {
  added: { bg: "bg-green-50", border: "border-green-200", text: "text-green-700", dot: "bg-green-500" },
  removed: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", dot: "bg-red-500" },
  modified: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", dot: "bg-amber-500" },
  unchanged: { bg: "bg-gray-50", border: "border-gray-200", text: "text-gray-500", dot: "bg-gray-400" },
};

const CHANGE_LABELS: Record<string, string> = {
  added: "新增",
  removed: "删除",
  modified: "修改",
  unchanged: "未变",
};

// ---------------------------------------------------------------------------
// VersionCompareView
// ---------------------------------------------------------------------------

interface VersionCompareViewProps {
  workspaceId: string;
  contractId: string;
}

export function VersionCompareView({ workspaceId, contractId }: VersionCompareViewProps) {
  const [versions, setVersions] = useState<VersionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [diff, setDiff] = useState<VersionDiff | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [selectedV1, setSelectedV1] = useState<number | null>(null);
  const [selectedV2, setSelectedV2] = useState<number | null>(null);

  // Fetch version history
  useEffect(() => {
    setLoading(true);
    authFetch(`/api/workspaces/${workspaceId}/contracts/${contractId}/versions`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setVersions(json.data || []);
      })
      .finally(() => setLoading(false));
  }, [workspaceId, contractId]);

  // Auto-select latest two versions
  useEffect(() => {
    if (versions.length >= 2 && selectedV1 === null) {
      setSelectedV1(versions[1].version);
      setSelectedV2(versions[0].version);
    }
  }, [versions, selectedV1]);

  // Fetch diff when selections change
  const fetchDiff = useCallback(() => {
    if (selectedV1 === null || selectedV2 === null) return;
    setDiffLoading(true);
    authFetch(
      `/api/workspaces/${workspaceId}/contracts/${contractId}/versions/compare?v1=${selectedV1}&v2=${selectedV2}`,
    )
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setDiff(json.data);
      })
      .finally(() => setDiffLoading(false));
  }, [workspaceId, contractId, selectedV1, selectedV2]);

  const stats = diff
    ? {
        added: diff.clauseDiffs.filter((c) => c.changeType === "added").length,
        removed: diff.clauseDiffs.filter((c) => c.changeType === "removed").length,
        modified: diff.clauseDiffs.filter((c) => c.changeType === "modified").length,
        unchanged: diff.clauseDiffs.filter((c) => c.changeType === "unchanged").length,
      }
    : null;

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (versions.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-400">
        <GitCompare className="h-12 w-12 mb-3" />
        <p className="text-sm">需要至少 2 个版本才能进行对比</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <GitCompare className="h-5 w-5 text-gray-600" />
        <h3 className="text-lg font-semibold text-gray-900">版本对比</h3>
      </div>

      {/* Version Selectors */}
      <div className="flex items-center gap-3">
        <select
          value={selectedV1 ?? ""}
          onChange={(e) => setSelectedV1(Number(e.target.value))}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm"
        >
          {versions.map((v) => (
            <option key={v.contractId} value={v.version}>
              v{v.version} — {v.fileName}
            </option>
          ))}
        </select>
        <ArrowLeftRight className="h-4 w-4 text-gray-400" />
        <select
          value={selectedV2 ?? ""}
          onChange={(e) => setSelectedV2(Number(e.target.value))}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm"
        >
          {versions.map((v) => (
            <option key={v.contractId} value={v.version}>
              v{v.version} — {v.fileName}
            </option>
          ))}
        </select>
        <button
          onClick={fetchDiff}
          disabled={diffLoading || selectedV1 === selectedV2}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 transition-colors"
        >
          {diffLoading ? "加载中..." : "对比"}
        </button>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm">
          {(Object.entries(stats) as [keyof typeof CHANGE_COLORS, number][]).map(([type, count]) => (
            <div key={type} className="flex items-center gap-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-full", CHANGE_COLORS[type].dot)} />
              <span className="text-gray-600">{CHANGE_LABELS[type]}</span>
              <span className="font-semibold text-gray-900">{count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Diff Content */}
      {diffLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : diff ? (
        <div className="space-y-2">
          {diff.clauseDiffs.map((clause, idx) => {
            const style = CHANGE_COLORS[clause.changeType];
            return (
              <div
                key={idx}
                className={cn(
                  "rounded-lg border p-4 transition-colors",
                  style.bg,
                  style.border,
                )}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium",
                      style.bg,
                      style.text,
                    )}
                  >
                    {CHANGE_LABELS[clause.changeType]}
                  </span>
                  {clause.category && (
                    <span className="text-xs text-gray-400">{clause.category}</span>
                  )}
                  {clause.changeType === "modified" && (
                    <div className="flex items-center gap-1 text-xs">
                      {clause.riskLevel1 !== clause.riskLevel2 && (
                        <>
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: RISK_COLORS[clause.riskLevel1] }}
                          />
                          <ArrowLeftRight className="h-3 w-3 text-gray-400" />
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: RISK_COLORS[clause.riskLevel2] }}
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {clause.clauseText1 && (
                    <div className="text-sm text-gray-700 whitespace-pre-wrap border-r border-gray-200/50 pr-4">
                      {clause.clauseText1}
                    </div>
                  )}
                  {clause.clauseText2 && (
                    <div className="text-sm text-gray-700 whitespace-pre-wrap">
                      {clause.clauseText2}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Version History List */}
      <div className="mt-6">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
          <Clock className="h-4 w-4" />
          版本历史
        </h4>
        <div className="space-y-1">
          {versions.map((v, idx) => (
            <div
              key={v.contractId}
              className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-gray-50 transition-colors"
            >
              <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-mono text-gray-600">
                v{v.version}
              </span>
              <FileText className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-700 flex-1">{v.fileName}</span>
              {v.versionNote && (
                <span className="text-xs text-gray-400">{v.versionNote}</span>
              )}
              <span className="text-xs text-gray-400">
                {new Date(v.createdAt).toLocaleDateString("zh-CN")}
              </span>
              {idx < versions.length - 1 && (
                <button
                  onClick={() => {
                    setSelectedV1(versions[idx + 1].version);
                    setSelectedV2(v.version);
                  }}
                  className="text-xs text-primary hover:underline"
                >
                  与上一版本对比
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
