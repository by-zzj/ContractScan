"use client";

import { useState, useEffect } from "react";
import { Upload, FileText, CheckCircle2, XCircle, Loader2, AlertTriangle } from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { FileDropZone, FilePreviewList } from "@/components/shared/file-drop-zone";
import { Button } from "@/components/ui/button";
import { useUpload } from "@/hooks/use-upload";
import { BATCH_MAX_FILES } from "@/lib/constants";

export default function UploadPage() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaceReady, setWorkspaceReady] = useState(false);

  const { status, fileItems, files, addFiles, removeFile, upload, isUploading } = useUpload({
    workspaceId,
  });

  useEffect(() => {
    authFetch("/api/workspaces")
      .then((r) => r.json())
      .then((data) => {
        const workspaces = data.data || [];
        if (workspaces.length > 0) {
          setWorkspaceId(workspaces[0].id);
          setWorkspaceReady(true);
        }
      })
      .catch(() => {
        setWorkspaceReady(false);
      });
  }, []);

  const pendingCount = fileItems.filter((f) => f.status === "pending").length;
  const hasFiles = fileItems.length > 0;
  const allDone = status === "done";

  return (
    <div className="animate-fade-up">
      <h2 className="text-2xl font-bold text-gray-900">上传合同</h2>
      <p className="mt-1 text-gray-500">
        支持 PDF、DOCX（最大 20MB），每月免费分析 3 份合同。最多可同时上传 {BATCH_MAX_FILES} 份。
      </p>

      <div className="mt-6">
        {!workspaceReady ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
              <Upload className="h-8 w-8 text-amber-500" />
            </div>
            <h3 className="mt-6 text-lg font-semibold text-gray-900">请先创建工作区</h3>
            <p className="mt-2 max-w-sm text-sm text-gray-500">
              你需要先创建一个工作区才能上传合同文件
            </p>
          </div>
        ) : (
          <>
            {!allDone && (
              <FileDropZone
                onFilesSelected={addFiles}
                disabled={isUploading}
                maxFiles={BATCH_MAX_FILES}
              />
            )}

            {/* File list with per-file status */}
            {hasFiles && (
              <ul className="mt-4 space-y-2">
                {fileItems.map((item, i) => (
                  <li
                    key={`${item.file.name}-${i}`}
                    className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3"
                  >
                    <FileText className="h-5 w-5 shrink-0 text-gray-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {item.file.name}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {item.status === "pending" && (
                          <span className="text-xs text-gray-400">等待上传</span>
                        )}
                        {item.status === "uploading" && (
                          <span className="text-xs text-blue-500">正在上传...</span>
                        )}
                        {item.status === "creating" && (
                          <span className="text-xs text-blue-500">创建记录...</span>
                        )}
                        {item.status === "analyzing" && (
                          <span className="text-xs text-blue-500">已启动分析</span>
                        )}
                        {item.status === "done" && (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle2 className="h-3 w-3" /> 完成
                          </span>
                        )}
                        {item.status === "error" && (
                          <span className="inline-flex items-center gap-1 text-xs text-red-600">
                            <XCircle className="h-3 w-3" /> {item.error || "失败"}
                          </span>
                        )}
                        {item.progress > 0 && item.progress < 100 && (
                          <div className="w-20 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-500"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    {!isUploading && item.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    )}
                    {isUploading && (item.status === "uploading" || item.status === "creating" || item.status === "analyzing") && (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0 text-primary" />
                    )}
                  </li>
                ))}
              </ul>
            )}

            {/* Upload button */}
            {hasFiles && !isUploading && status !== "done" && (
              <div className="mt-4 flex justify-end">
                <Button onClick={upload}>
                  开始上传并分析{fileItems.length > 1 ? `（${fileItems.length} 份）` : ""}
                </Button>
              </div>
            )}

            {/* Overall progress during batch upload */}
            {isUploading && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">
                    正在处理{" "}
                    {fileItems.filter((f) => f.status === "done").length + 1}/
                    {fileItems.length} 份合同...
                  </span>
                </div>
              </div>
            )}

            {/* Done state */}
            {allDone && (
              <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-6 py-8 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
                <h3 className="mt-4 text-lg font-semibold text-gray-900">
                  {fileItems.filter((f) => f.status === "done").length}/{fileItems.length} 份合同上传成功
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  AI 正在后台分析合同条款，稍后即可查看结果
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <Button onClick={() => window.location.reload()}>
                    继续上传
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.location.href = "/contracts"}
                  >
                    查看合同列表
                  </Button>
                </div>
              </div>
            )}

            {/* Error state (overall) */}
            {status === "error" && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <div>
                    <p className="font-medium text-red-800">上传失败</p>
                    <p className="text-sm text-red-700">
                      所有文件上传均未成功，请检查文件后重试。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
