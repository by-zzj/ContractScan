"use client";

import { useState, useCallback } from "react";
import {
  Search,
  FileText,
  AlertTriangle,
  MessageSquare,
  Loader2,
  ChevronRight,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { CLAUSE_CATEGORY_LABELS, RISK_LEVEL_LABELS } from "@/lib/constants";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SearchResult {
  id: string;
  type: "contract" | "clause" | "annotation";
  title: string;
  snippet: string;
  contractId: string;
  contractName: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// SmartSearchView
// ---------------------------------------------------------------------------

interface SmartSearchViewProps {
  workspaceId: string;
  onNavigateToContract?: (contractId: string, clauseId?: string) => void;
}

export function SmartSearchView({ workspaceId, onNavigateToContract }: SmartSearchViewProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<string>("");

  const doSearch = useCallback(
    async (searchQuery: string, pageNum: number) => {
      if (!searchQuery.trim()) return;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("q", searchQuery.trim());
        params.set("page", String(pageNum));
        params.set("pageSize", "20");
        if (typeFilter) params.set("type", typeFilter);

        const res = await authFetch(
          `/api/workspaces/${workspaceId}/search?${params.toString()}`,
        );
        const json = await res.json();
        if (json.success) {
          setResults(json.data || []);
          setTotal(json.meta?.total || 0);
        }
      } finally {
        setLoading(false);
        setSearched(true);
      }
    },
    [workspaceId, typeFilter],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    doSearch(query, 1);
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case "contract":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "clause":
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case "annotation":
        return <MessageSquare className="h-4 w-4 text-purple-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-400" />;
    }
  };

  const typeLabel = (type: string) => {
    switch (type) {
      case "contract": return "合同";
      case "clause": return "条款";
      case "annotation": return "标注";
      default: return type;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="全局搜索合同、条款、标注..."
          className="w-full rounded-lg border border-gray-200 pl-9 pr-20 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setResults([]); setSearched(false); }}
              className="rounded p-1 text-gray-400 hover:text-gray-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "搜索"}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex items-center gap-2">
        {(["", "contract", "clause", "annotation"] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setTypeFilter(t); if (searched) { setPage(1); doSearch(query, 1); } }}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium border transition-colors",
              typeFilter === t
                ? "bg-primary text-white border-primary"
                : "bg-white text-gray-600 border-gray-200 hover:border-gray-300",
            )}
          >
            {t === "" ? "全部" : typeLabel(t)}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="rounded-lg border border-gray-100 bg-white p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-full" />
            </div>
          ))}
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="flex flex-col items-center py-12 text-gray-400">
          <Search className="h-10 w-10 mb-2" />
          <p className="text-sm">未找到匹配结果</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <>
          <p className="text-xs text-gray-400">
            找到 {total} 条结果
          </p>
          <div className="space-y-2">
            {results.map((r) => (
              <button
                key={`${r.type}-${r.id}`}
                onClick={() => onNavigateToContract?.(r.contractId)}
                className="w-full text-left rounded-lg border border-gray-100 bg-white p-4 hover:border-gray-200 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 shrink-0">{typeIcon(r.type)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs rounded bg-gray-100 px-1.5 py-0.5 text-gray-500">
                        {typeLabel(r.type)}
                      </span>
                      <h4 className="font-medium text-sm text-gray-900 truncate">
                        {r.title}
                      </h4>
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-2 mt-1">
                      {r.snippet}
                    </p>
                    {r.contractName && (
                      <p className="text-xs text-gray-400 mt-1">
                        来自：{r.contractName}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 shrink-0 mt-1" />
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
