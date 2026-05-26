"use client";

import { useState } from "react";
import {
  Share2,
  Copy,
  Check,
  Lock,
  Globe,
  Trash2,
  Loader2,
  X,
} from "lucide-react";
import { authFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ShareLink {
  id: string;
  token: string;
  password: string | null;
  expiresAt: string | null;
  viewCount: number;
  createdAt: string;
}

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  contractId: string;
}

export function ShareDialog({
  open,
  onClose,
  workspaceId,
  contractId,
}: ShareDialogProps) {
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [expireDays, setExpireDays] = useState(7);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const fetchLinks = async () => {
    setLoading(true);
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/share`,
      );
      const json = await res.json();
      if (json.success) setLinks(json.data || []);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    if (open) fetchLinks();
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      const params = new URLSearchParams({ expireDays: String(expireDays) });
      if (password) params.set("password", password);

      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/share?${params.toString()}`,
        { method: "POST" },
      );
      const json = await res.json();
      if (json.success) {
        toast.success("分享链接已创建");
        fetchLinks();
        setPassword("");
      } else {
        toast.error(json.error?.message || "创建失败");
      }
    } catch {
      toast.error("创建分享链接失败");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (linkId: string) => {
    await authFetch(`/api/workspaces/${workspaceId}/share/links/${linkId}`, {
      method: "DELETE",
    });
    setLinks((prev) => prev.filter((l) => l.id !== linkId));
    toast.success("已撤销");
  };

  const handleCopy = (token: string) => {
    const url = `${window.location.origin}/share/${token}`;
    navigator.clipboard.writeText(url);
    setCopied(token);
    toast.success("已复制链接");
    setTimeout(() => setCopied(null), 2000);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Share2 className="h-4 w-4" />
            分享合同
          </h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Create form */}
        <div className="space-y-3 mb-4 p-3 rounded-lg bg-gray-50">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-gray-400" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="设置密码（留空则无需密码）"
              className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-xs focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-gray-400" />
            <select
              value={expireDays}
              onChange={(e) => setExpireDays(Number(e.target.value))}
              className="flex-1 rounded-md border border-gray-200 px-3 py-1.5 text-xs"
            >
              <option value="1">1 天后过期</option>
              <option value="7">7 天后过期</option>
              <option value="30">30 天后过期</option>
              <option value="0">永不过期</option>
            </select>
          </div>
          <button
            onClick={handleCreate}
            disabled={creating}
            className="w-full rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin mx-auto" /> : "生成分享链接"}
          </button>
        </div>

        {/* Existing links */}
        {loading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : links.length > 0 ? (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {links.map((link) => (
              <div
                key={link.id}
                className="flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-2 text-xs"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-gray-700 truncate">
                    /share/{link.token.slice(0, 12)}...
                  </p>
                  <p className="text-gray-400 mt-0.5">
                    查看 {link.viewCount} 次
                    {link.expiresAt && (
                      <span> · 过期 {new Date(link.expiresAt).toLocaleDateString("zh-CN")}</span>
                    )}
                    {link.password && <span> · 密码保护</span>}
                  </p>
                </div>
                <button
                  onClick={() => handleCopy(link.token)}
                  className="rounded p-1 text-gray-400 hover:text-primary hover:bg-gray-50"
                >
                  {copied === link.token ? (
                    <Check className="h-3.5 w-3.5 text-green-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={() => handleRevoke(link.id)}
                  className="rounded p-1 text-gray-400 hover:text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400 text-center py-4">暂无分享链接</p>
        )}
      </div>
    </div>
  );
}
