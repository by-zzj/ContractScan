"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  BookOpen,
  Plus,
  Copy,
  Trash2,
  Star,
  FileText,
  Tags,
  Loader2,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CLAUSE_CATEGORY_LABELS } from "@/lib/constants";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ClauseLibraryItem {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  riskLevel: string | null;
  usageCount: number;
  isPublic: boolean;
  createdAt: string;
}

interface ClauseTemplate {
  id: string;
  name: string;
  description: string | null;
  clauseIds: string[];
  isDefault: boolean;
  createdAt: string;
  clauses?: ClauseLibraryItem[];
}

interface ClauseMatch {
  clauseId: string;
  title: string;
  similarityScore: number;
}

// ---------------------------------------------------------------------------
// ClauseLibraryView
// ---------------------------------------------------------------------------

interface ClauseLibraryViewProps {
  workspaceId: string;
}

export function ClauseLibraryView({ workspaceId }: ClauseLibraryViewProps) {
  const [clauses, setClauses] = useState<ClauseLibraryItem[]>([]);
  const [templates, setTemplates] = useState<ClauseTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [activeTab, setActiveTab] = useState<"library" | "templates">("library");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("other");
  const [newTags, setNewTags] = useState("");
  const [newRiskLevel, setNewRiskLevel] = useState("");
  const [matches, setMatches] = useState<ClauseMatch[]>([]);
  const [matching, setMatching] = useState(false);
  const [matchText, setMatchText] = useState("");

  const fetchClauses = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (category) params.set("category", category);

    const res = await authFetch(
      `/api/workspaces/${workspaceId}/clause-library?${params.toString()}`,
    );
    const json = await res.json();
    if (json.success) setClauses(json.data || []);
  }, [workspaceId, query, category]);

  const fetchTemplates = useCallback(async () => {
    const res = await authFetch(`/api/workspaces/${workspaceId}/templates`);
    const json = await res.json();
    if (json.success) setTemplates(json.data || []);
  }, [workspaceId]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchClauses(), fetchTemplates()]).finally(() => setLoading(false));
  }, [fetchClauses, fetchTemplates]);

  // Create clause
  const handleCreateClause = async () => {
    if (!newTitle.trim() || !newContent.trim()) { toast.error("请填写标题和内容"); return; }
    setCreating(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/clause-library`, {
        method: "POST",
        body: JSON.stringify({
          title: newTitle.trim(),
          content: newContent.trim(),
          category: newCategory,
          tags: newTags.split(",").map((t) => t.trim()).filter(Boolean),
          riskLevel: newRiskLevel || null,
          isPublic: false,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("条款已保存到库");
        setNewTitle(""); setNewContent(""); setNewTags("");
        fetchClauses();
      } else {
        toast.error(json.error?.message || "保存失败");
      }
    } catch {
      toast.error("保存条款失败");
    } finally {
      setCreating(false);
    }
  };

  // Delete clause
  const handleDeleteClause = async (id: string) => {
    if (!confirm("确定从条款库中移除此条款？")) return;
    await authFetch(`/api/workspaces/${workspaceId}/clause-library/${id}`, { method: "DELETE" });
    fetchClauses();
    toast.success("已移除");
  };

  // Match against clause text
  const handleMatch = async () => {
    if (!matchText.trim()) return;
    setMatching(true);
    const res = await authFetch(`/api/workspaces/${workspaceId}/clause-library/match`, {
      method: "POST",
      body: JSON.stringify({ text: matchText.trim() }),
    });
    const json = await res.json();
    if (json.success) setMatches(json.data || []);
    setMatching(false);
  };

  // Generate draft from template
  const handleGenerateDraft = async (templateId: string) => {
    toast.info("正在生成合同草案...");
    const res = await authFetch(
      `/api/workspaces/${workspaceId}/templates/${templateId}/generate`,
    );
    const json = await res.json();
    if (json.success) {
      toast.success("合同草案已生成");
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1 w-fit">
        {(["library", "templates"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              activeTab === tab
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700",
            )}
          >
            {tab === "library" ? "条款库" : "合同模板"}
          </button>
        ))}
      </div>

      {activeTab === "library" && (
        <>
          {/* Search */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="全文搜索条款库..."
                className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="">全部分类</option>
              {Object.entries(CLAUSE_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          {/* Create new */}
          <details className="rounded-lg border border-gray-200 bg-white">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">
              <Plus className="inline h-4 w-4 mr-1" />
              添加条款
            </summary>
            <div className="px-4 pb-4 space-y-3">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="条款标题"
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="条款内容"
                rows={4}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <div className="flex gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm"
                >
                  {Object.entries(CLAUSE_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <select
                  value={newRiskLevel}
                  onChange={(e) => setNewRiskLevel(e.target.value)}
                  className="rounded-md border border-gray-200 px-3 py-2 text-sm"
                >
                  <option value="">无风险等级</option>
                  <option value="high">高风险</option>
                  <option value="medium">中风险</option>
                  <option value="low">低风险</option>
                  <option value="info">提示</option>
                </select>
              </div>
              <input
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="标签，用逗号分隔"
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <button
                onClick={handleCreateClause}
                disabled={creating}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {creating ? "保存中..." : "保存到条款库"}
              </button>
            </div>
          </details>

          {/* AI Match */}
          <details className="rounded-lg border border-gray-200 bg-white">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">
              <Star className="inline h-4 w-4 mr-1 text-amber-500" />
              AI 相似条款匹配
            </summary>
            <div className="px-4 pb-4 space-y-3">
              <textarea
                value={matchText}
                onChange={(e) => setMatchText(e.target.value)}
                placeholder="粘贴条款文本，AI 将匹配库中的相似条款..."
                rows={3}
                className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <button
                onClick={handleMatch}
                disabled={matching || !matchText.trim()}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {matching ? <Loader2 className="inline h-4 w-4 animate-spin mr-1" /> : null}
                匹配条款
              </button>
              {matches.length > 0 && (
                <div className="space-y-2 mt-3">
                  {matches.map((m) => (
                    <div key={m.clauseId} className="flex items-center gap-2 rounded bg-gray-50 px-3 py-2 text-sm">
                      <span className="font-medium text-gray-700">{m.title}</span>
                      <span className="text-xs text-green-600">
                        {(m.similarityScore * 100).toFixed(0)}% 相似
                      </span>
                      <Copy className="h-3.5 w-3.5 ml-auto text-gray-400 cursor-pointer hover:text-primary" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </details>

          {/* Clause list */}
          <div className="space-y-2">
            {clauses.map((clause) => (
              <div
                key={clause.id}
                className="rounded-lg border border-gray-100 bg-white p-4 hover:border-gray-200 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm text-gray-900">{clause.title}</h4>
                      <span className="text-xs text-gray-400">
                        {CLAUSE_CATEGORY_LABELS[clause.category] || clause.category}
                      </span>
                      {clause.riskLevel && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                          {clause.riskLevel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 line-clamp-2">{clause.content}</p>
                    {clause.tags && clause.tags.length > 0 && (
                      <div className="flex items-center gap-1 mt-2">
                        <Tags className="h-3 w-3 text-gray-400" />
                        {clause.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] text-gray-400">{clause.usageCount}次使用</span>
                    <button
                      onClick={() => handleDeleteClause(clause.id)}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {clauses.length === 0 && (
              <div className="flex flex-col items-center py-8 text-gray-400">
                <BookOpen className="h-10 w-10 mb-2" />
                <p className="text-sm">条款库为空，开始添加常用条款</p>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "templates" && (
        <div className="space-y-3">
          {templates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="rounded-lg border border-gray-100 bg-white p-4 hover:border-gray-200 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-sm text-gray-900">{tmpl.name}</h4>
                  {tmpl.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{tmpl.description}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {tmpl.clauseIds.length} 个条款
                    {tmpl.isDefault && " · 默认模板"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleGenerateDraft(tmpl.id)}
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover transition-colors"
                  >
                    <FileText className="inline h-3.5 w-3.5 mr-1" />
                    生成草案
                  </button>
                </div>
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="flex flex-col items-center py-8 text-gray-400">
              <FileText className="h-10 w-10 mb-2" />
              <p className="text-sm">暂无合同模板</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
