import Link from "next/link";
import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "注册 - ContractScan AI",
};

export default function SignupPage() {
  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 text-center">注册</h2>
      <p className="mt-1 text-sm text-gray-500 text-center">
        创建您的账户，开始分析合同风险
      </p>
      <div className="mt-6">
        <SignupForm />
      </div>
      <p className="mt-6 text-center text-sm text-gray-500">
        已有账户？{" "}
        <Link href="/login" className="font-medium text-primary hover:text-primary-hover">
          立即登录
        </Link>
      </p>
    </div>
  );
}
