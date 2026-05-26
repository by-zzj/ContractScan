"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/api/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User, CreditCard, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";

const profileSchema = z.object({
  fullName: z.string().trim().min(1, "请输入姓名").max(100, "姓名不能超过100个字符"),
  language: z.enum(["zh-CN", "en-US"]),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const [profile, setProfile] = useState<ProfileFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    authFetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.data) {
          const p = { fullName: data.data.fullName, language: data.data.language || "zh-CN" };
          setProfile(p);
          reset(p);
        }
      })
      .catch(() => setError("加载个人资料失败"))
      .finally(() => setLoading(false));
  }, [reset]);

  async function onSubmit(data: ProfileFormData) {
    setError(null);
    setSaved(false);

    const res = await authFetch("/api/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const json = await res.json();
      setError(json.error?.message || "保存失败");
      return;
    }

    setProfile(data);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="animate-fade-up space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">设置</h2>

      {/* Profile Form */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
            <User className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">个人资料</h3>
            <p className="text-sm text-gray-500">编辑你的姓名和语言偏好</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-32" />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
            {error && (
              <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800 border border-red-200">
                {error}
              </div>
            )}

            {saved && (
              <div className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-800 border border-green-200">
                个人资料已更新
              </div>
            )}

            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                姓名
              </label>
              <Input
                id="fullName"
                placeholder="请输入姓名"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
            </div>

            <div>
              <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-1">
                语言偏好
              </label>
              <select
                id="language"
                className="block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                {...register("language")}
              >
                <option value="zh-CN">中文（简体）</option>
                <option value="en-US">English (US)</option>
              </select>
            </div>

            <Button type="submit" loading={isSubmitting}>
              <Save className="h-4 w-4" /> 保存更改
            </Button>
          </form>
        )}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/settings/billing"
          className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:border-primary/30 transition-colors"
        >
          <CreditCard className="h-6 w-6 text-primary" />
          <h3 className="mt-3 font-semibold text-gray-900">订阅管理</h3>
          <p className="mt-1 text-sm text-gray-500">查看和升级订阅方案</p>
        </Link>
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm opacity-50">
          <User className="h-6 w-6 text-gray-400" />
          <h3 className="mt-3 font-semibold text-gray-900">通知偏好</h3>
          <p className="mt-1 text-sm text-gray-500">管理邮件和应用内通知（即将推出）</p>
        </div>
      </div>
    </div>
  );
}
