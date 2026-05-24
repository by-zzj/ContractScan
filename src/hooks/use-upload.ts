"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { BATCH_MAX_FILES } from "@/lib/constants";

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

export function useUpload({ workspaceId, onComplete }: UseUploadOptions) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [fileItems, setFileItems] = useState<FileItem[]>([]);
  const [overallError, setOverallError] = useState<string | null>(null);

  const addFiles = useCallback((newFiles: File[]) => {
    setFileItems((prev) => {
      const combined = [...prev, ...newFiles.map((f) => ({
        file: f,
        status: "pending" as const,
        progress: 0,
        contractId: null,
        error: null,
      }))].slice(0, BATCH_MAX_FILES);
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

  const upload = useCallback(async () => {
    if (fileItems.length === 0) return;

    const supabase = createClient();
    setStatus("uploading");
    setOverallError(null);

    let completed = 0;
    let hasError = false;

    for (let i = 0; i < fileItems.length; i++) {
      const item = fileItems[i];

      // Update status: uploading
      setFileItems((prev) => prev.map((f, idx) =>
        idx === i ? { ...f, status: "uploading", progress: 10 } : f,
      ));

      try {
        const filePath = `${workspaceId}/${Date.now()}_${item.file.name}`;

        const { error: uploadError } = await supabase.storage
          .from("contracts")
          .upload(filePath, item.file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw new Error(`文件上传失败: ${uploadError.message}`);

        setFileItems((prev) => prev.map((f, idx) =>
          idx === i ? { ...f, progress: 40, status: "creating" } : f,
        ));

        // Create contract record
        const response = await fetch("/api/contracts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: item.file.name,
            fileSize: item.file.size,
            fileType: item.file.type,
            filePath,
            workspaceId,
          }),
        });

        if (!response.ok) {
          const body = await response.json();
          throw new Error(body.error?.message || "创建合同记录失败");
        }

        const { data: contract } = await response.json();

        setFileItems((prev) => prev.map((f, idx) =>
          idx === i ? { ...f, progress: 70, status: "analyzing", contractId: contract.id } : f,
        ));

        // Trigger analysis
        const analyzeRes = await fetch(`/api/contracts/${contract.id}/analyze`, {
          method: "POST",
        });

        if (!analyzeRes.ok) {
          const body = await analyzeRes.json();
          throw new Error(body.error?.message || "启动分析失败");
        }

        setFileItems((prev) => prev.map((f, idx) =>
          idx === i ? { ...f, progress: 100, status: "done" } : f,
        ));
        completed++;
      } catch (err) {
        hasError = true;
        const message = err instanceof Error ? err.message : "处理失败";
        setFileItems((prev) => prev.map((f, idx) =>
          idx === i ? { ...f, status: "error", error: message } : f,
        ));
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
      if (failed > 0) toast.error(`${failed} 份合同处理失败`);
    }

    if (completed > 0) {
      onComplete?.();
      router.push("/contracts");
    }
  }, [fileItems, workspaceId, router, onComplete]);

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
