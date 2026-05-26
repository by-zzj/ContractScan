"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { BATCH_MAX_FILES } from "@/lib/constants";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FileItem {
  file: File;
  status: "pending" | "uploading" | "creating" | "analyzing" | "done" | "error";
  progress: number;
  contractId: string | null;
  error: string | null;
}

interface UseUploadOptions {
  workspaceId: string;
  onComplete?: () => void;
}

interface PresignedUrlResponse {
  contractId: string;
  uploadUrl: string;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useUpload({ workspaceId, onComplete }: UseUploadOptions) {
  const router = useRouter();
  const [status, setStatus] = useState<
    "idle" | "uploading" | "done" | "error"
  >("idle");
  const [fileItems, setFileItems] = useState<FileItem[]>([]);
  const [overallError, setOverallError] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // File management
  // -------------------------------------------------------------------------

  const addFiles = useCallback((newFiles: File[]) => {
    setFileItems((prev) => {
      const combined = [
        ...prev,
        ...newFiles.map((f) => ({
          file: f,
          status: "pending" as const,
          progress: 0,
          contractId: null,
          error: null,
        })),
      ].slice(0, BATCH_MAX_FILES);
      return combined;
    });
    setStatus("idle");
    setOverallError(null);
  }, []);

  const removeFile = useCallback((index: number) => {
    setFileItems((prev) => prev.filter((_, i) => i !== index));
    setStatus("idle");
    setOverallError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Upload — presigned URL flow (MinIO)
  // -------------------------------------------------------------------------

  const upload = useCallback(async () => {
    if (fileItems.length === 0) return;

    setStatus("uploading");
    setOverallError(null);

    let completed = 0;
    let hasError = false;

    for (let i = 0; i < fileItems.length; i++) {
      const item = fileItems[i];

      // Mark as uploading
      setFileItems((prev) =>
        prev.map((f, idx) =>
          idx === i ? { ...f, status: "uploading", progress: 10 } : f,
        ),
      );

      try {
        // Step 1: Request a presigned PUT URL from the backend
        const presignedResult = await api.post<PresignedUrlResponse>(
          `/api/workspaces/${workspaceId}/contracts`,
          {
            fileName: item.file.name,
            fileSize: item.file.size,
            fileType: item.file.type,
          },
        );

        if (!presignedResult.success) {
          throw new Error(
            presignedResult.error?.message || "获取上传地址失败",
          );
        }

        const { contractId, uploadUrl } = presignedResult.data;

        setFileItems((prev) =>
          prev.map((f, idx) =>
            idx === i ? { ...f, progress: 30, status: "uploading" } : f,
          ),
        );

        // Step 2: PUT the file directly to the presigned MinIO URL
        const uploadRes = await fetch(uploadUrl, {
          method: "PUT",
          body: item.file,
          headers: {
            "Content-Type": item.file.type || "application/octet-stream",
          },
        });

        if (!uploadRes.ok) {
          throw new Error("文件上传失败，请重试");
        }

        setFileItems((prev) =>
          prev.map((f, idx) =>
            idx === i
              ? {
                  ...f,
                  progress: 70,
                  status: "analyzing",
                  contractId,
                }
              : f,
          ),
        );

        // Step 3: Trigger AI analysis
        const analyzeRes = await fetch(
          `/api/workspaces/${workspaceId}/contracts/${contractId}/analysis`,
          { method: "POST" },
        );

        if (!analyzeRes.ok) {
          const body = await analyzeRes.json().catch(() => ({}));
          throw new Error(
            body.error?.message || "启动分析失败",
          );
        }

        setFileItems((prev) =>
          prev.map((f, idx) =>
            idx === i
              ? { ...f, progress: 100, status: "done" }
              : f,
          ),
        );
        completed++;
      } catch (err) {
        hasError = true;
        const message =
          err instanceof Error ? err.message : "处理失败";
        setFileItems((prev) =>
          prev.map((f, idx) =>
            idx === i
              ? { ...f, status: "error", error: message }
              : f,
          ),
        );
      }
    }

    setStatus("done");

    if (completed > 0) {
      toast.success(
        fileItems.length === 1
          ? "合同上传成功，AI 正在分析中"
          : `${completed}/${fileItems.length} 份合同已上传，AI 正在分析中`,
      );
    }
    if (hasError) {
      const failed = fileItems.length - completed;
      if (failed > 0) {
        toast.error(`${failed} 份合同处理失败`);
      }
    }

    if (completed > 0) {
      onComplete?.();
      router.push("/contracts");
    }
  }, [fileItems, workspaceId, router, onComplete]);

  // -------------------------------------------------------------------------
  // Derived state
  // -------------------------------------------------------------------------

  const fileList: File[] = fileItems.map((f) => f.file);
  const isUploading = status === "uploading";

  return {
    status,
    fileItems,
    files: fileList,
    addFiles,
    removeFile,
    upload,
    isUploading,
    overallError,
  };
}
