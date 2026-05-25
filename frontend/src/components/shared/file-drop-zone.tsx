"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ALLOWED_EXTENSIONS, MAX_FILE_SIZE_MB } from "@/lib/constants";

interface FileDropZoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  maxFiles?: number;
}

export function FileDropZone({
  onFilesSelected,
  disabled = false,
  maxFiles = 1,
}: FileDropZoneProps) {
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (accepted: File[], rejected: { file: File; errors: readonly { code: string; message: string }[] }[]) => {
      setError(null);

      if (rejected.length > 0) {
        const first = rejected[0];
        const code = first.errors[0]?.code;
        if (code === "file-too-large") {
          setError(`文件大小超过 ${MAX_FILE_SIZE_MB}MB 限制`);
        } else if (code === "file-invalid-type") {
          setError(`不支持的文件格式，仅支持 ${ALLOWED_EXTENSIONS.join("、")}`);
        } else {
          setError(first.errors[0]?.message || "文件无效");
        }
        return;
      }

      if (accepted.length > 0) {
        onFilesSelected(accepted.slice(0, maxFiles));
      }
    },
    [onFilesSelected, maxFiles],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled,
    maxFiles,
    maxSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
  });

  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-16 text-center transition-colors cursor-pointer",
          isDragActive && "border-primary bg-primary/5",
          !isDragActive && "border-gray-200 hover:border-gray-300 bg-white",
          disabled && "opacity-50 cursor-not-allowed",
          error && "border-red-300 bg-red-50",
        )}
      >
        <input {...getInputProps()} />
        <div
          className={cn(
            "flex h-16 w-16 items-center justify-center rounded-full",
            isDragActive ? "bg-primary/10" : error ? "bg-red-100" : "bg-blue-50",
          )}
        >
          {isDragActive ? (
            <FileText className="h-8 w-8 text-primary" />
          ) : error ? (
            <AlertTriangle className="h-8 w-8 text-red-500" />
          ) : (
            <Upload className="h-8 w-8 text-primary" />
          )}
        </div>
        <h3 className="mt-6 text-lg font-semibold text-gray-900">
          {isDragActive ? "松开以添加文件" : "拖拽文件到此处或点击上传"}
        </h3>
        <p className="mt-2 max-w-sm text-sm text-gray-500">
          支持 PDF 和 DOCX 格式，文件大小不超过 {MAX_FILE_SIZE_MB}MB
        </p>
        {error && (
          <p className="mt-3 text-sm font-medium text-red-600">{error}</p>
        )}
      </div>
    </div>
  );
}

interface FilePreviewListProps {
  files: File[];
  onRemove: (index: number) => void;
  uploading?: boolean;
}

export function FilePreviewList({ files, onRemove, uploading }: FilePreviewListProps) {
  if (files.length === 0) return null;

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <ul className="mt-4 space-y-2">
      {files.map((file, i) => (
        <li
          key={`${file.name}-${i}`}
          className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3"
        >
          <FileText className="h-5 w-5 shrink-0 text-gray-400" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">{file.name}</p>
            <p className="text-xs text-gray-500">{formatSize(file.size)}</p>
          </div>
          {uploading && (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          )}
          {!uploading && (
            <button
              type="button"
              onClick={() => onRemove(i)}
              className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
