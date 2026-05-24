"use client";

import { useEffect } from "react";
import { RefreshCw, Home } from "lucide-react";
import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center px-4">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
        <RefreshCw className="h-8 w-8 text-red-500" />
      </div>
      <h2 className="mt-6 text-xl font-semibold text-gray-900">页面加载失败</h2>
      <p className="mt-2 text-sm text-gray-500 max-w-sm">
        加载此页面时遇到错误，请重试或返回工作台。
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> 重试
        </button>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Home className="h-4 w-4" /> 返回工作台
        </Link>
      </div>
    </div>
  );
}
