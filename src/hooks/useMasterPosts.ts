"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { MasterPost } from "@/types";
import { masterPostService } from "@/services/masterPostService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";
import type { CreateMasterPostDto } from "@/lib/api-gen/types.gen";

export const PostType = {
  TRAFFIC: "TRAFFIC",
  WAREHOUSE: "WAREHOUSE",
  UNIT_DUTY: "UNIT_DUTY",
  PATROL_ROUTE: "PATROL_ROUTE",
} as const satisfies Record<string, CreateMasterPostDto["type"]>;

export type PostType = CreateMasterPostDto["type"];

const FALLBACK_MASTER_POSTS: MasterPost[] = [
  {
    id: 9001,
    name: "Chốt B+ 01",
    type: "B_PLUS",
    description: "Mock fallback",
    displayOrder: 1,
  },
  {
    id: 9002,
    name: "Chốt B+ 02",
    type: "B_PLUS",
    description: "Mock fallback",
    displayOrder: 2,
  },
  {
    id: 9011,
    name: "Chốt B 01",
    type: "B_REGULAR",
    description: "Mock fallback",
    displayOrder: 3,
  },
  {
    id: 9012,
    name: "Chốt B 02",
    type: "B_REGULAR",
    description: "Mock fallback",
    displayOrder: 4,
  },
];

type UseMasterPostsOptions = {
  type?: PostType | PostType[];
  enabled?: boolean;
};

export const useMasterPosts = (options?: UseMasterPostsOptions) => {
  const { type, enabled = true } = options ?? {};
  
  // Normalize type to array for consistent query key
  const typeKey = Array.isArray(type) ? type.sort().join(',') : type;
  
  const query = useQuery({
    queryKey: [...QUERY_KEYS.masterPosts, { type: typeKey }],
    queryFn: () => masterPostService.getMasterPosts(type),
    enabled,
  });

  useEffect(() => {
    if (query.isError) {
      logger.error("useMasterPosts", "LOAD_FAILED", query.error);
    }
  }, [query.isError, query.error]);

  const posts = useMemo(() => {
    if (query.data && query.data.length > 0) {
      return query.data;
    }
    // Only use fallback if no type filter is specified (should not happen in tabbed interface)
    // If type filter is specified, return empty array to show "no data" message
    if (type) {
      return [];
    }
    return FALLBACK_MASTER_POSTS;
  }, [query.data, type]);

  const derivedError =
    query.isError && !query.isPending
      ? "Đang sử dụng dữ liệu fallback vì API chưa sẵn sàng."
      : query.isSuccess && query.data?.length === 0
        ? "API trả về danh sách rỗng. Đang sử dụng dữ liệu fallback."
        : null;

  return {
    posts,
    loading: query.isPending,
    error: derivedError,
    refetch: query.refetch,
  };
};
