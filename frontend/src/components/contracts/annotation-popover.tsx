"use client";

import { X, MessageSquare, Edit3, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AnnotationData {
  id: string;
  type: "highlight" | "underline" | "comment";
  color: string;
  content: string;
  createdAt?: string;
}

interface AnnotationPopoverProps {
  annotation: AnnotationData | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onEdit?: (id: string) => void;
}

export function AnnotationPopover({
  annotation,
  position,
  onClose,
  onDelete,
  onEdit,
}: AnnotationPopoverProps) {
  if (!annotation || !position) return null;

  return (
    <div
      className="absolute z-50 w-72 animate-fade-in"
      style={{
        left: `${position.x}px`,
        top: `${position.y + 12}px`,
      }}
    >
      {/* Arrow */}
      <div
        className="absolute -top-1.5 left-4 h-3 w-3 rotate-45 bg-white border-l border-t border-gray-200"
      />

      <div className="rounded-xl border border-gray-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: annotation.color }}
            />
            <span className="text-xs font-medium text-gray-700">
              {annotation.type === "comment" ? "注释" : "高亮标注"}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3">
          <p className="text-sm text-gray-700 whitespace-pre-wrap">
            {annotation.content || "（无内容）"}
          </p>
          {annotation.createdAt && (
            <p className="mt-2 text-xs text-gray-400">
              {new Date(annotation.createdAt).toLocaleString("zh-CN")}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 px-3 py-2 border-t border-gray-100 bg-gray-50/50 rounded-b-xl">
          {onEdit && (
            <button
              onClick={() => onEdit(annotation.id)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" />
              编辑
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(annotation.id)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
