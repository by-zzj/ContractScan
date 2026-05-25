"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50">
          <RefreshCw className="h-10 w-10 text-red-500" />
        </div>
        <h1 className="mt-8 text-2xl font-extrabold text-gray-900">
          出现错误
        </h1>
        <p className="mt-3 text-sm text-gray-500 max-w-sm mx-auto">
          应用程序遇到了意外错误。请尝试刷新页面，如果问题持续存在请联系支持。
        </p>
        {error.digest && (
          <p className="mt-2 text-xs text-gray-400">
            错误 ID: {error.digest}
          </p>
        )}
        <button
          onClick={reset}
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> 重试
        </button>
      </div>
    </div>
  );
}
