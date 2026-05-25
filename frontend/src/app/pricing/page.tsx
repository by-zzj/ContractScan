import Link from "next/link";
import { Shield, Check, ArrowRight } from "lucide-react";
import { PRICING_PLANS } from "@/lib/stripe/plans";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-gray-900">
            <Shield className="h-6 w-6 text-primary" />
            ContractScan
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900">登录</Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
            >
              免费开始 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
              选择适合你的方案
            </h1>
            <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto">
              从小团队到企业级，我们提供灵活的定价方案
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-3 max-w-5xl mx-auto">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl border p-8 shadow-sm ${
                  plan.highlighted
                    ? "border-primary bg-white shadow-xl shadow-primary/10 ring-2 ring-primary scale-[1.02]"
                    : "border-gray-200 bg-white"
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-xs font-semibold text-white">
                    推荐
                  </div>
                )}
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <div className="mt-4">
                  <span className="text-4xl font-extrabold text-gray-900">
                    {plan.price === 0 ? "免费" : `¥${plan.price}`}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-gray-500">/月</span>
                  )}
                </div>
                <ul className="mt-8 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-gray-600">
                      <Check className="h-5 w-5 shrink-0 text-green-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  {plan.id === "free" ? (
                    <Link
                      href="/signup"
                      className="block w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      免费开始
                    </Link>
                  ) : (
                    <Link
                      href={`/signup?plan=${plan.id}`}
                      className={`block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold transition-colors ${
                        plan.highlighted
                          ? "bg-primary text-white hover:bg-primary-hover shadow-lg shadow-primary/25"
                          : "bg-gray-900 text-white hover:bg-gray-800"
                      }`}
                    >
                      选择 {plan.name}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-100 py-12 text-center">
        <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
          <Shield className="h-4 w-4" />
          ContractScan AI
        </div>
      </footer>
    </div>
  );
}
