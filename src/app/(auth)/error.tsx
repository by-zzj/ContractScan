"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import Link from "next/link";

export default function AuthError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Auth error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50">
          <RefreshCw className="h-10 w-10 text-red-500" />
        </div>
        <h1 className="mt-8 text-2xl font-extrabold text-gray-900">
          认证页面加载失败
        </h1>
        <p className="mt-3 text-sm text-gray-500 max-w-sm mx-auto">
          请重试，或返回登录页面重新开始。
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
          >
            <RefreshCw className="h-4 w-4" /> 重试
          </button>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            返回登录
          </Link>
        </div>
      </div>
    </div>
  );
}
