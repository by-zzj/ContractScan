import { ScanSearch } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3">
            <ScanSearch className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-gray-900">ContractScan AI</h1>
          </div>
          <p className="mt-2 text-sm text-gray-500">智能合同风险分析平台</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
