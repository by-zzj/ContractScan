"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setServerError(null);

    const res = await api.post("/api/auth/forgot-password", {
      email: data.email,
    });

    if (!res.success) {
      setServerError(res.error?.message ?? "发送失败，请稍后再试");
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="text-center">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>
        <h2 className="mt-6 text-xl font-semibold text-gray-900">邮件已发送</h2>
        <p className="mt-2 text-sm text-gray-500">
          如果该邮箱已注册账户，你将会收到一封包含重置密码链接的邮件。
        </p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            返回登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
            <Mail className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <h2 className="mt-6 text-xl font-semibold text-gray-900">忘记密码</h2>
        <p className="mt-1 text-sm text-gray-500">
          输入你的注册邮箱，我们将发送重置密码链接
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        {serverError && (
          <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800 border border-red-200">
            {serverError}
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            邮箱
          </label>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>

        <Button type="submit" className="w-full" loading={isSubmitting}>
          发送重置链接
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        <Link
          href="/login"
          className="font-medium text-primary hover:text-primary-hover"
        >
          <ArrowLeft className="inline h-3.5 w-3.5" /> 返回登录
        </Link>
      </p>
    </div>
  );
}
