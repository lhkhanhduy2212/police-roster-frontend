"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, Pencil } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useMasterPosts } from "@/hooks/useMasterPosts";
import type { MasterPost } from "@/types";
import { masterPostService } from "@/services/masterPostService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";

type ReorderPayload = {
  reorderedPosts: MasterPost[];
  ids: number[];
};

type PostTableProps = {
  onSelectPost?: (post: MasterPost) => void;
};

export function PostTable(props: PostTableProps = {}) {
  const { onSelectPost } = props;
  const { posts: allPosts, loading, error } = useMasterPosts();
  const queryClient = useQueryClient();
  const TEXT = VI_POLICE_TEXT.roster.postTable;
  const ACTIONS = VI_POLICE_TEXT.common.actions;
  const EMPTY = VI_POLICE_TEXT.common.empty;

  // Sort posts by type priority, then by displayOrder
  // Priority: TRAFFIC > WAREHOUSE > UNIT_DUTY > PATROL_ROUTE
  const posts = useMemo(() => {
    const typePriority: Record<string, number> = {
      TRAFFIC: 1,
      WAREHOUSE: 2,
      UNIT_DUTY: 3,
      PATROL_ROUTE: 4,
      B_PLUS: 0, // B+ posts first
      B_REGULAR: 0.5, // B regular posts after B+
    };

    return [...allPosts].sort((a, b) => {
      // First, sort by type priority
      const aPriority = typePriority[a.type] ?? 999;
      const bPriority = typePriority[b.type] ?? 999;
      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }
      
      // Then by displayOrder
      const aOrder = a.displayOrder ?? 999;
      const bOrder = b.displayOrder ?? 999;
      return aOrder - bOrder;
    });
  }, [allPosts]);

  const reorderMutation = useMutation({
    mutationFn: (payload: ReorderPayload) =>
      masterPostService.reorderPosts(payload.reorderedPosts),
    onMutate: async ({ reorderedPosts }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.masterPosts });
      const previousPosts = queryClient.getQueryData<MasterPost[]>(
        QUERY_KEYS.masterPosts,
      );
      queryClient.setQueryData(QUERY_KEYS.masterPosts, reorderedPosts);
      return { previousPosts };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousPosts) {
        queryClient.setQueryData(QUERY_KEYS.masterPosts, context.previousPosts);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.masterPosts });
    },
  });

  const handleMove = (index: number, direction: "up" | "down") => {
    if (reorderMutation.isPending || posts.length <= 1) {
      return;
    }
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= posts.length) {
      return;
    }

    const swapped = [...posts];
    [swapped[index], swapped[targetIndex]] = [
      swapped[targetIndex],
      swapped[index],
    ];
    const normalized = swapped.map((post, idx) => ({
      ...post,
      displayOrder: idx + 1,
    }));
    reorderMutation.mutate({
      reorderedPosts: normalized,
      ids: normalized.map((post) => post.id),
    });
  };

  const isSaving = reorderMutation.isPending;

  const handleSelectPost = (post: MasterPost) => {
    if (onSelectPost) {
      onSelectPost(post);
    }
  };

  return (
    <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
            Phân công địa bàn
          </p>
          <div>
            <h3 className="text-xl font-semibold text-slate-900">
              {TEXT.title}
            </h3>
            <p className="text-sm text-slate-500">{TEXT.subtitle}</p>
          </div>
        </div>
        {isSaving ? (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            Đang lưu thứ tự...
          </span>
        ) : null}
      </div>
      {error ? (
        <p className="mt-3 text-xs text-rose-600">{error}</p>
      ) : null}
      <div className="mt-5 overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        {loading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-[#0f2740] text-[11px] font-semibold uppercase tracking-wider text-white">
              <tr>
                <th className="px-4 py-3 text-center">{TEXT.columns.order}</th>
                <th className="px-4 py-3 text-left">{TEXT.columns.name}</th>
                <th className="px-4 py-3 text-center">{TEXT.columns.type}</th>
                <th className="px-4 py-3 text-left">
                  {TEXT.columns.description}
                </th>
                <th className="px-4 py-3 text-center">
                  {TEXT.columns.managingTeam}
                </th>
                <th className="px-4 py-3 text-center">
                  {TEXT.columns.actions}
                </th>
              </tr>
            </thead>
            <tbody className="text-[13px] text-slate-700">
              {posts.map((post, index) => {
                const order = post.displayOrder ?? index + 1;
                const disableUp = index === 0 || isSaving;
                const disableDown = index === posts.length - 1 || isSaving;
                const rowBg = index % 2 === 0 ? "bg-white" : "bg-slate-50/60";

                return (
                  <tr
                    key={post.id}
                    className={`${rowBg} border-b border-gray-100 transition-colors hover:bg-gray-50`}
                  >
                    <td className="px-4 py-3 text-center font-semibold text-slate-900">
                      {order}
                    </td>
                    <td className="px-4 py-3 text-left font-semibold text-slate-900">
                      {post.name}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge
                        variant={
                          post.type === "B_PLUS" ? "warning" : "neutral"
                        }
                        className="text-xs font-semibold tracking-wide"
                      >
                        {post.type === "B_PLUS" ? "B+" : "B"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-left text-slate-600">
                      <span className="block max-w-3xl">
                        {post.description ?? EMPTY.description}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {post.managingTeamName ? (
                        <Badge className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {post.managingTeamName}
                        </Badge>
                      ) : (
                        <span className="text-xs font-semibold text-orange-600">
                          Chưa phân công
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="flex items-center gap-1 rounded-full bg-slate-100 px-1 py-1">
                          <button
                            type="button"
                            onClick={() => handleMove(index, "up")}
                            disabled={disableUp}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-white disabled:opacity-40"
                            title={ACTIONS.moveUp}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(index, "down")}
                            disabled={disableDown}
                            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-white disabled:opacity-40"
                            title={ACTIONS.moveDown}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {onSelectPost ? (
                          <button
                            type="button"
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-blue-50 px-3 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                            onClick={() => handleSelectPost(post)}
                            title={ACTIONS.edit}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Điều chỉnh
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}


