import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "登录 - ContractScan AI",
};

export default function LoginPage() {
  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 text-center">登录</h2>
      <p className="mt-1 text-sm text-gray-500 text-center">
        登录您的账户以继续
      </p>
      <div className="mt-6">
        <LoginForm />
      </div>
      <p className="mt-6 text-center text-sm text-gray-500">
        还没有账户？{" "}
        <Link href="/signup" className="font-medium text-primary hover:text-primary-hover">
          立即注册
        </Link>
      </p>
    </div>
  );
}
