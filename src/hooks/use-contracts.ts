"use client";

import { useQuery } from "@tanstack/react-query";
import type { Contract } from "@/types/domain";

interface ContractListParams {
  workspaceId: string;
  page?: number;
  pageSize?: number;
  status?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  search?: string;
}

interface ContractListResponse {
  data: Contract[];
  meta: { total: number; page: number; pageSize: number; totalPages: number };
}

export function useContracts(params: ContractListParams) {
  return useQuery<ContractListResponse>({
    queryKey: ["contracts", params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      searchParams.set("page", String(params.page || 1));
      searchParams.set("pageSize", String(params.pageSize || 20));
      searchParams.set("workspaceId", params.workspaceId);
      if (params.status) searchParams.set("status", params.status);
      if (params.sortBy) searchParams.set("sortBy", params.sortBy);
      if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);
      if (params.search) searchParams.set("search", params.search);

      const res = await fetch(`/api/contracts?${searchParams.toString()}`);
      if (!res.ok) throw new Error("加载合同列表失败");
      return res.json();
    },
    enabled: !!params.workspaceId,
    staleTime: 30_000,
  });
}

export function useContract(id: string) {
  return useQuery<{ data: Contract }>({
    queryKey: ["contract", id],
    queryFn: async () => {
      const res = await fetch(`/api/contracts/${id}`);
      if (!res.ok) throw new Error("加载合同失败");
      return res.json();
    },
    enabled: !!id,
  });
}
