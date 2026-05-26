"use client";

import { useState, useEffect } from "react";
import { MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authFetch } from "@/lib/api/client";

interface Comment {
  id: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  authorId: string;
}

export function CommentThread({
  contractId,
  clauseId,
  workspaceId,
}: {
  contractId: string;
  clauseId: string;
  workspaceId: string;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded || comments.length > 0) return;
    fetchComments();
  }, [expanded]);

  async function fetchComments() {
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/clauses/${clauseId}/comments`,
      );
      const json = await res.json();
      setComments(json.data || []);
    } catch {
      setError("加载评论失败");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/clauses/${clauseId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: newComment }),
        },
      );
      if (!res.ok) throw new Error();
      setNewComment("");
      await fetchComments();
    } catch {
      setError("发送评论失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      {!expanded ? (
        <button
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          评论 ({comments.length})
        </button>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">
              评论 ({comments.length})
            </span>
            <button
              onClick={() => setExpanded(false)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              收起
            </button>
          </div>

          {comments.map((comment) => (
            <div key={comment.id} className="rounded-lg bg-gray-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-700">
                  {comment.authorId ? comment.authorId.slice(0, 8) : "用户"}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(comment.createdAt).toLocaleDateString("zh-CN")}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-600">{comment.body}</p>
            </div>
          ))}

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="添加评论..."
              className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Button
              type="submit"
              size="sm"
              disabled={loading || !newComment.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}
