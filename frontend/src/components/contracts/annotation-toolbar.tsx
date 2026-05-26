"use client";

import {
  Highlighter,
  Underline,
  MessageSquare,
  Strikethrough,
  Square,
  Trash2,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AnnotationTool =
  | "highlight"
  | "underline"
  | "comment"
  | "strikeout"
  | "rectangle";

interface AnnotationToolbarProps {
  activeTool: AnnotationTool | null;
  activeColor: string;
  onToolSelect: (tool: AnnotationTool) => void;
  onToolDeselect: () => void;
  onColorChange: (color: string) => void;
  onExportPdf: () => void;
  onClearAll: () => void;
  annotationCount: number;
  exporting: boolean;
}

// ---------------------------------------------------------------------------
// Preset colors
// ---------------------------------------------------------------------------

const COLORS = [
  "#FFE082", // yellow
  "#EF9A9A", // red
  "#A5D6A7", // green
  "#90CAF9", // blue
  "#FFCC80", // orange
  "#CE93D8", // purple
];

// ---------------------------------------------------------------------------
// AnnotationToolbar
// ---------------------------------------------------------------------------

export function AnnotationToolbar({
  activeTool,
  activeColor,
  onToolSelect,
  onToolDeselect,
  onColorChange,
  onExportPdf,
  onClearAll,
  annotationCount,
  exporting,
}: AnnotationToolbarProps) {
  const tools: Array<{
    id: AnnotationTool;
    icon: React.ReactNode;
    label: string;
  }> = [
    { id: "highlight", icon: <Highlighter className="h-4 w-4" />, label: "高亮" },
    { id: "underline", icon: <Underline className="h-4 w-4" />, label: "下划线" },
    { id: "comment", icon: <MessageSquare className="h-4 w-4" />, label: "注释" },
    { id: "strikeout", icon: <Strikethrough className="h-4 w-4" />, label: "删除线" },
    { id: "rectangle", icon: <Square className="h-4 w-4" />, label: "框选" },
  ];

  return (
    <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
      {/* Annotation tools */}
      {tools.map((tool) => (
        <button
          key={tool.id}
          type="button"
          onClick={() =>
            activeTool === tool.id ? onToolDeselect() : onToolSelect(tool.id)
          }
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
            activeTool === tool.id
              ? "bg-primary/10 text-primary"
              : "text-gray-600 hover:bg-gray-100",
          )}
          title={tool.label}
        >
          {tool.icon}
          <span className="hidden sm:inline">{tool.label}</span>
        </button>
      ))}

      {/* Divider */}
      <div className="mx-1 h-5 w-px bg-gray-200" />

      {/* Color picker */}
      <div className="flex items-center gap-0.5">
        {COLORS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onColorChange(color)}
            className={cn(
              "h-5 w-5 rounded-full border-2 transition-all",
              activeColor === color
                ? "border-gray-800 scale-110"
                : "border-transparent hover:scale-105",
            )}
            style={{ backgroundColor: color }}
            title={color}
          />
        ))}
      </div>

      {/* Divider */}
      <div className="mx-1 h-5 w-px bg-gray-200" />

      {/* Actions */}
      <button
        type="button"
        onClick={onExportPdf}
        disabled={exporting}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
        title="导出带标注的 PDF"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">
          {exporting ? "导出中..." : "导出"}
        </span>
      </button>

      {annotationCount > 0 && (
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
          title="清除所有标注"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">清除 ({annotationCount})</span>
        </button>
      )}
    </div>
  );
}
