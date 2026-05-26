"use client";

import { useState, useCallback, useEffect } from "react";
import { authFetch } from "@/lib/api/client";

export interface UserAnnotation {
  id: string;
  contractId: string;
  userId: string;
  annotationType: "highlight" | "underline" | "comment" | "strikeout" | "rectangle";
  color: string;
  position: {
    page: number;
    x: number;
    y: number;
    width: number;
    height: number;
    anchor?: { paragraphIndex: number; charOffset: number };
  };
  content: string;
  riskInfo?: {
    riskLevel?: string;
    category?: string;
    note?: string;
  };
  createdAt: string;
}

interface CreateAnnotationInput {
  annotationType: string;
  color: string;
  position: Record<string, unknown>;
  content: string;
  riskInfo?: Record<string, unknown>;
}

export function useAnnotations(workspaceId: string | null, contractId: string) {
  const [annotations, setAnnotations] = useState<UserAnnotation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnnotations = useCallback(async () => {
    if (!workspaceId || !contractId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(
        `/api/workspaces/${workspaceId}/contracts/${contractId}/annotations`
      );
      const json = await res.json();
      if (json.success) {
        setAnnotations(json.data || []);
      } else {
        setError(json.error?.message || "加载标注失败");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载标注失败");
    } finally {
      setLoading(false);
    }
  }, [workspaceId, contractId]);

  useEffect(() => {
    fetchAnnotations();
  }, [fetchAnnotations]);

  const createAnnotation = useCallback(
    async (input: CreateAnnotationInput): Promise<UserAnnotation | null> => {
      if (!workspaceId || !contractId) return null;
      try {
        const res = await authFetch(
          `/api/workspaces/${workspaceId}/contracts/${contractId}/annotations`,
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        const json = await res.json();
        if (json.success) {
          setAnnotations((prev) => [...prev, json.data]);
          return json.data;
        }
        return null;
      } catch {
        return null;
      }
    },
    [workspaceId, contractId]
  );

  const deleteAnnotation = useCallback(
    async (annotationId: string): Promise<boolean> => {
      if (!workspaceId || !contractId) return false;
      try {
        const res = await authFetch(
          `/api/workspaces/${workspaceId}/contracts/${contractId}/annotations/${annotationId}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (json.success) {
          setAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    [workspaceId, contractId]
  );

  return {
    annotations,
    loading,
    error,
    createAnnotation,
    deleteAnnotation,
    refetch: fetchAnnotations,
  };
}
