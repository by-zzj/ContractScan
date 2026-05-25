import "server-only";

import Stripe from "stripe";

let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (_stripe) return _stripe;

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY environment variable is not set");
  }

  _stripe = new Stripe(key, {
    apiVersion: "2025-02-24.acacia",
    typescript: true,
  });

  return _stripe;
}

export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return (getStripe() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

export interface PricingPlan {
  id: string;
  name: string;
  tier: "free" | "pro" | "enterprise";
  price: number;
  currency: string;
  interval: string;
  priceId: string;
  features: string[];
  highlighted?: boolean;
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "免费版",
    tier: "free" as const,
    price: 0,
    currency: "CNY",
    interval: "month",
    priceId: "",
    features: [
      "每月 3 份合同分析",
      "PDF 和 DOCX 支持",
      "基础风险分析",
      "条款修改建议",
      "合同列表管理",
    ],
  },
  {
    id: "pro",
    name: "专业版",
    tier: "pro" as const,
    price: 99,
    currency: "CNY",
    interval: "month",
    priceId: process.env.STRIPE_PRO_PRICE_ID || "",
    features: [
      "每月 50 份合同分析",
      "优先分析队列",
      "高级风险分析",
      "条款修改建议",
      "合同历史记录",
      "数据导出",
      "邮件通知",
    ],
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "企业版",
    tier: "enterprise" as const,
    price: 499,
    currency: "CNY",
    interval: "month",
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || "",
    features: [
      "无限合同分析",
      "最高优先级队列",
      "全部 Pro 功能",
      "团队协作（最多 10 人）",
      "API 访问",
      "专属客户支持",
      "自定义条款模板",
      "审计日志",
    ],
  },
];
