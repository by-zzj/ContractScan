"use client";

import { useState, useEffect, useCallback } from "react";
import { Tags, Plus, X, Loader2 } from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ContractTag {
  id: string;
  name: string;
  color: string;
  usageCount: number;
}

// ---------------------------------------------------------------------------
// ContractTagsPanel
// ---------------------------------------------------------------------------

interface ContractTagsPanelProps {
  workspaceId: string;
  contractId?: string;
  selectedTagIds?: string[];
  onTagsChange?: (tagIds: string[]) => void;
}

export function ContractTagsPanel({
  workspaceId,
  contractId,
  selectedTagIds = [],
  onTagsChange,
}: ContractTagsPanelProps) {
  const [tags, setTags] = useState<ContractTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#3B82F6");
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const PRESET_COLORS = [
    "#EF4444", "#F97316", "#EAB308", "#22C55E",
    "#3B82F6", "#6366F1", "#A855F7", "#EC4899",
  ];

  const fetchTags = useCallback(async () => {
    const res = await authFetch(`/api/workspaces/${workspaceId}/tags`);
    const json = await res.json();
    if (json.success) setTags(json.data || []);
  }, [workspaceId]);

  useEffect(() => {
    fetchTags().finally(() => setLoading(false));
  }, [fetchTags]);

  const handleCreate = async () => {
    if (!newName.trim()) { toast.error("请输入标签名称"); return; }
    setCreating(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/tags`, {
        method: "POST",
        body: JSON.stringify({ name: newName.trim(), color: newColor }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success("标签已创建");
        setNewName("");
        setShowCreate(false);
        fetchTags();
      } else {
        toast.error(json.error?.message || "创建失败");
      }
    } catch {
      toast.error("创建标签失败");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (tagId: string) => {
    if (!confirm("确定删除此标签？它将从所有合同中移除。")) return;
    await authFetch(`/api/workspaces/${workspaceId}/tags/${tagId}`, {
      method: "DELETE",
    });
    fetchTags();
    if (selectedTagIds.includes(tagId) && onTagsChange) {
      onTagsChange(selectedTagIds.filter(id => id !== tagId));
    }
    toast.success("已删除");
  };

  const toggleTag = (tagId: string) => {
    if (!onTagsChange) return;
    if (selectedTagIds.includes(tagId)) {
      onTagsChange(selectedTagIds.filter(id => id !== tagId));
    } else {
      onTagsChange([...selectedTagIds, tagId]);
    }
  };

  const handleSaveToContract = async () => {
    if (!contractId || !onTagsChange) return;
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/tags`,
        {
          method: "PUT",
          body: JSON.stringify({ tagIds: selectedTagIds }),
        },
      );
      const json = await res.json();
      if (json.success) {
        toast.success("标签已更新");
      } else {
        toast.error(json.error?.message || "保存失败");
      }
    } catch {
      toast.error("保存标签失败");
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-6 w-16" />
        <div className="flex gap-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-7 w-16 rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Tag List */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <Tags className="h-4 w-4 text-gray-400 shrink-0" />
        {tags.map((tag) => {
          const isSelected = selectedTagIds.includes(tag.id);
          return (
            <button
              key={tag.id}
              onClick={() => toggleTag(tag.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                handleDelete(tag.id);
              }}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border transition-all",
                isSelected
                  ? "text-white shadow-sm"
                  : "text-gray-600 bg-white border-gray-200 hover:border-gray-300",
              )}
              style={
                isSelected
                  ? { backgroundColor: tag.color, borderColor: tag.color }
                  : { borderColor: tag.color + "40" }
              }
            >
              {tag.name}
              {isSelected && <X className="h-3 w-3 cursor-pointer" />}
              <span className="text-[10px] opacity-60">{tag.usageCount}</span>
            </button>
          );
        })}

        {/* Add Tag Button */}
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center rounded-full border border-dashed border-gray-300 px-2.5 py-1 text-xs text-gray-400 hover:border-primary hover:text-primary transition-colors"
        >
          <Plus className="h-3 w-3 mr-0.5" />
          新建
        </button>
      </div>

      {/* Save to Contract */}
      {contractId && onTagsChange && (
        <button
          onClick={handleSaveToContract}
          className="text-xs text-primary hover:underline"
        >
          保存标签到合同
        </button>
      )}

      {/* Create Form */}
      {showCreate && (
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="标签名"
            className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <div className="flex items-center gap-0.5">
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => setNewColor(color)}
                className={cn(
                  "h-5 w-5 rounded-full border-2 transition-transform",
                  newColor === color ? "scale-125 border-gray-800" : "border-white",
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <button
            onClick={handleCreate}
            disabled={creating || !newName.trim()}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "添加"}
          </button>
        </div>
      )}

      {/* Hint */}
      <p className="text-[10px] text-gray-400">右键标签可删除</p>
    </div>
  );
}
