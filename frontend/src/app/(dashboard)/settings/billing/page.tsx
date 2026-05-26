"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Shield, Check, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { authFetch } from "@/lib/api/client";
import { PRICING_PLANS } from "@/lib/stripe/plans";
import type { Subscription } from "@/types/domain";

function BillingContent() {
  const searchParams = useSearchParams();
  const [workspaceId, setWorkspaceId] = useState("");
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const success = searchParams.get("success");

  useEffect(() => {
    authFetch("/api/workspaces")
      .then((r) => r.json())
      .then((data) => {
        const workspaces = data.data || [];
        if (workspaces.length > 0) {
          setWorkspaceId(workspaces[0].id);
          return authFetch(`/api/workspaces/${workspaces[0].id}/subscription`);
        }
        return null;
      })
      .then((r) => (r ? r.json() : null))
      .then((data) => {
        if (data?.data) setSubscription(data.data);
      })
      .catch(() => setError("加载订阅信息失败"))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpgrade(planId: string) {
    setActionLoading(planId);
    try {
      const res = await authFetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId: planId }),
      });
      const json = await res.json();
      if (json.data?.url) {
        window.location.assign(json.data.url);
      } else {
        throw new Error(json.error?.message || "创建支付链接失败");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "支付初始化失败");
    } finally {
      setActionLoading(null);
    }
  }

  async function handlePortal() {
    setActionLoading("portal");
    try {
      const res = await authFetch("/api/billing/customer-portal", {
        method: "POST",
      });
      const json = await res.json();
      if (json.data?.url) {
        window.location.assign(json.data.url);
      } else {
        throw new Error(json.error?.message || "创建管理链接失败");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => window.location.reload()}
        retryLabel="重试"
      />
    );
  }

  const currentPlan = PRICING_PLANS.find((p) => p.id === subscription?.tier || p.id === "free") || PRICING_PLANS[0];
  const currentTier = subscription?.tier || "free";

  return (
    <div className="animate-fade-up space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">账单与订阅</h2>

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          支付成功！你的订阅已激活。感谢你的支持。
        </div>
      )}

      {/* Current Plan */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h3 className="text-lg font-semibold text-gray-900">当前套餐</h3>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold text-gray-900">{currentPlan.name}</p>
            <p className="mt-1 text-sm text-gray-500">
              {currentPlan.price === 0 ? "免费" : `¥${currentPlan.price}/月`}
              {subscription?.status && subscription.status !== "active" && (
                <span className="ml-2 text-amber-600">({subscription.status})</span>
              )}
            </p>
          </div>
          {currentTier !== "free" && (
            <Button variant="outline" onClick={handlePortal} loading={actionLoading === "portal"}>
              管理订阅 <ExternalLink className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Plans */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">可用套餐</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRICING_PLANS.map((plan) => {
            const isCurrent = plan.id === currentTier || (plan.id === "free" && currentTier === "free");
            const canUpgrade = !isCurrent && plan.id !== "free";

            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-6 ${
                  plan.highlighted
                    ? "border-primary ring-1 ring-primary"
                    : "border-gray-200"
                } bg-white`}
              >
                <h4 className="font-bold text-gray-900">{plan.name}</h4>
                <p className="mt-2 text-3xl font-extrabold text-gray-900">
                  {plan.price === 0 ? "免费" : `¥${plan.price}`}
                </p>
                <ul className="mt-4 space-y-2">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-gray-500">
                      <Check className="h-3.5 w-3.5 shrink-0 text-green-500 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  {isCurrent ? (
                    <Button variant="secondary" className="w-full" disabled>
                      当前套餐
                    </Button>
                  ) : canUpgrade ? (
                    <Button
                      className="w-full"
                      onClick={() => handleUpgrade(plan.id)}
                      loading={actionLoading === plan.id}
                    >
                      升级到 {plan.name}
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full" disabled>
                      当前套餐
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
