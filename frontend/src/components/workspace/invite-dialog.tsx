"use client";

import { useState } from "react";
import { UserPlus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { authFetch } from "@/lib/api/client";

interface InviteDialogProps {
  workspaceId: string;
  open: boolean;
  onClose: () => void;
}

export function InviteDialog({ workspaceId, open, onClose }: InviteDialogProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin" | "viewer">("member");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleInvite() {
    if (!email.trim()) return;

    setLoading(true);
    try {
      const res = await authFetch(`/api/workspaces/${workspaceId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error?.message || "邀请失败");
      }

      toast.success(`已向 ${email} 发送邀请`);
      setEmail("");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "邀请失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">邀请成员</h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="invite-email" className="block text-sm font-medium text-gray-700 mb-1">
              邮箱地址
            </label>
            <Input
              id="invite-email"
              type="email"
              placeholder="colleague@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleInvite()}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              角色
            </label>
            <div className="flex gap-2">
              {([
                { value: "member" as const, label: "成员", desc: "查看和分析合同" },
                { value: "admin" as const, label: "管理员", desc: "管理成员和设置" },
                { value: "viewer" as const, label: "查看者", desc: "仅查看合同" },
              ]).map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`flex-1 rounded-lg border p-3 text-left text-sm transition-colors ${
                    role === r.value
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className="font-medium text-gray-900">{r.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{r.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button onClick={handleInvite} loading={loading} disabled={!email.trim()}>
            发送邀请
          </Button>
        </div>
      </div>
    </div>
  );
}
