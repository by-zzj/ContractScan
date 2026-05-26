"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Shield, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authFetch } from "@/lib/api/client";

export default function InviteAcceptPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function accept() {
      try {
        const res = await authFetch(`/api/invitations/${token}/accept`, {
          method: "POST",
        });

        if (!res.ok) {
          const json = await res.json();
          throw new Error(json.error?.message || "接受邀请失败");
        }

        setSuccess(true);
        const json = await res.json();
        setTimeout(() => {
          router.push("/dashboard");
        }, 2000);
      } catch (err) {
        setError(err instanceof Error ? err.message : "操作失败");
      } finally {
        setLoading(false);
      }
    }

    accept();
  }, [token, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="text-center max-w-sm">
        {loading && (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <h1 className="mt-6 text-xl font-bold text-gray-900">正在处理邀请...</h1>
            <p className="mt-2 text-sm text-gray-500">请稍候，正在验证邀请链接</p>
          </>
        )}

        {success && (
          <>
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
            <h1 className="mt-6 text-xl font-bold text-gray-900">加入成功！</h1>
            <p className="mt-2 text-sm text-gray-500">
              你已成功加入工作区，即将跳转到工作台...
            </p>
          </>
        )}

        {error && (
          <>
            <XCircle className="h-16 w-16 text-red-400 mx-auto" />
            <h1 className="mt-6 text-xl font-bold text-gray-900">邀请无效</h1>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Button onClick={() => router.push("/dashboard")}>
                前往工作台
              </Button>
              <Button variant="outline" onClick={() => router.push("/login")}>
                重新登录
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
