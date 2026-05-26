"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Lock, CheckCircle, Loader2 } from "lucide-react";

const schema = z
  .object({
    password: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(128, "密码不能超过128个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [checkingToken, setCheckingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (!token) {
      queueMicrotask(() => {
        setCheckingToken(false);
        setTokenValid(false);
      });
      return;
    }

    // Verify the reset token with the backend.
    api
      .get("/api/auth/verify-reset-token", { token })
      .then((res) => {
        setTokenValid(res.success);
        setCheckingToken(false);
      })
      .catch(() => {
        setTokenValid(false);
        setCheckingToken(false);
      });
  }, [token]);

  async function onSubmit(data: FormData) {
    setServerError(null);

    const res = await api.post("/api/auth/reset-password", {
      token,
      password: data.password,
    });

    if (!res.success) {
      setServerError(res.error?.message ?? "密码重置失败，请稍后再试");
      return;
    }

    setDone(true);
    setTimeout(() => {
      router.push("/login?reset=success");
    }, 2000);
  }

  if (checkingToken) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="text-center">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <Lock className="h-8 w-8 text-amber-500" />
          </div>
        </div>
        <h2 className="mt-6 text-xl font-semibold text-gray-900">
          链接无效或已过期
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          重置密码链接无效或已过期，请重新申请。
        </p>
        <div className="mt-6">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary hover:text-primary-hover"
          >
            重新发送重置邮件
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>
        <h2 className="mt-6 text-xl font-semibold text-gray-900">密码已重置</h2>
        <p className="mt-2 text-sm text-gray-500">
          密码修改成功，即将跳转到登录页面...
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
            <Lock className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <h2 className="mt-6 text-xl font-semibold text-gray-900">设置新密码</h2>
        <p className="mt-1 text-sm text-gray-500">请输入你的新密码</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        {serverError && (
          <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800 border border-red-200">
            {serverError}
          </div>
        )}

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            新密码
          </label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="至少8位，包含大小写字母和数字"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            确认密码
          </label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="再次输入新密码"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>

        <Button type="submit" className="w-full" loading={isSubmitting}>
          重置密码
        </Button>
      </form>
    </div>
  );
}
