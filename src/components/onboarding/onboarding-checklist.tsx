"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, Circle, ArrowRight, Upload, Users, FileText, Search } from "lucide-react";
import { useRouter } from "next/navigation";

interface Step {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  href: string;
}

const steps: Step[] = [
  {
    id: "try_sample",
    label: "查看示例分析",
    description: "快速了解 ContractScan 如何分析合同风险",
    icon: <Search className="h-5 w-5" />,
    href: "/contracts",
  },
  {
    id: "upload",
    label: "上传第一份合同",
    description: "上传 PDF 或 DOCX 格式的合同文件",
    icon: <Upload className="h-5 w-5" />,
    href: "/upload",
  },
  {
    id: "invite",
    label: "邀请团队成员",
    description: "与团队成员协作审查合同",
    icon: <Users className="h-5 w-5" />,
    href: "/workspace",
  },
  {
    id: "review",
    label: "探索风险分析结果",
    description: "查看合同的风险等级、分类和修改建议",
    icon: <FileText className="h-5 w-5" />,
    href: "/contracts",
  },
];

export function OnboardingChecklist() {
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [seeding, setSeeding] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const router = useRouter();

  function toggle(id: string) {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSeedSample() {
    setSeeding(true);
    try {
      const res = await fetch("/api/onboarding/seed", { method: "POST" });
      if (res.ok) {
        setSeeded(true);
        setCompleted((prev) => new Set([...prev, "try_sample"]));
        const json = await res.json();
        setTimeout(() => router.push(`/contracts/${json.data.contractId}`), 1000);
      }
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="rounded-xl border-2 border-blue-200 bg-gradient-to-b from-blue-50/50 to-white p-6">
      <div className="mb-5">
        <h3 className="text-lg font-semibold text-gray-900">欢迎使用 ContractScan AI</h3>
        <p className="mt-1 text-sm text-gray-500">
          完成以下步骤，快速上手合同风险分析
        </p>
      </div>

      <div className="space-y-3">
        {steps.map((step) => {
          const isDone = completed.has(step.id);
          return (
            <div
              key={step.id}
              className="flex items-center gap-4 rounded-lg border border-gray-100 bg-white p-3 transition-colors hover:border-gray-200"
            >
              <button
                onClick={() => {
                  if (step.id === "try_sample") {
                    handleSeedSample();
                  } else {
                    toggle(step.id);
                    router.push(step.href);
                  }
                }}
                className="shrink-0 text-gray-400 hover:text-primary transition-colors"
                disabled={seeding && step.id === "try_sample"}
              >
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : seeding && step.id === "try_sample" ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                ) : (
                  <Circle className="h-5 w-5" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900">{step.label}</p>
                <p className="text-xs text-gray-500">{step.description}</p>
              </div>

              <button
                onClick={() => {
                  if (step.id === "try_sample") {
                    handleSeedSample();
                  } else {
                    router.push(step.href);
                  }
                }}
                className="shrink-0 rounded-full p-1.5 text-gray-300 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {seeded && (
        <p className="mt-4 text-sm text-green-600 text-center animate-fade-up">
          示例合同已创建，正在跳转...
        </p>
      )}

      <div className="mt-4 text-center">
        <p className="text-xs text-gray-400">
          {completed.size} / {steps.length} 已完成
        </p>
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${(completed.size / steps.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
