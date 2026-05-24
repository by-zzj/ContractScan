import Link from "next/link";
import { FileSearch, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50">
          <FileSearch className="h-10 w-10 text-blue-500" />
        </div>
        <h1 className="mt-8 text-4xl font-extrabold text-gray-900">404</h1>
        <p className="mt-3 text-lg text-gray-500">
          页面未找到
        </p>
        <p className="mt-2 text-sm text-gray-400 max-w-sm mx-auto">
          你查找的页面不存在或已被移动。请检查链接是否正确，或返回首页。
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> 返回首页
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            前往工作台
          </Link>
        </div>
      </div>
    </div>
  );
}
