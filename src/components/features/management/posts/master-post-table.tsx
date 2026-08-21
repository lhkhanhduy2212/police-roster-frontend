"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, Pencil } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useMasterPosts, PostType } from "@/hooks/useMasterPosts";
import type { MasterPost, ShiftEntry } from "@/types";
import { masterPostService } from "@/services/masterPostService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import { logger } from "@/utils/logger";

type ReorderPayload = {
  reorderedPosts: MasterPost[];
  ids: number[];
};

type MasterPostTableProps = {
  type?: PostType | PostType[];
  onSelectPost?: (post: MasterPost) => void;
  canManage?: boolean;
};

// Parse shiftConfig and format for display
// Handles both JSON string (legacy) and native array (new format)
const parseShiftConfig = (config?: string | ShiftEntry[] | null): ShiftEntry[] => {
  if (!config) {
    return [];
  }

  // New format: Already an array (native JSON)
  if (Array.isArray(config)) {
    return config.map((item, index) => {
      if (typeof item === 'object' && item !== null) {
        const obj = item as unknown as Record<string, unknown>;
        const labelValue = obj.label || obj.Label;
        const startTimeValue = obj.startTime || obj.StartTime;
        const endTimeValue = obj.endTime || obj.EndTime;
        
        return {
          label: (labelValue && typeof labelValue === "string") ? labelValue : `Ca ${index + 1}`,
          startTime: (startTimeValue && typeof startTimeValue === "string" && startTimeValue.trim()) 
            ? startTimeValue.trim() 
            : undefined,
          endTime: (endTimeValue && typeof endTimeValue === "string" && endTimeValue.trim()) 
            ? endTimeValue.trim() 
            : undefined,
        };
      }
      // If item is a string, treat as label only
      if (typeof item === 'string') {
        return {
          label: item,
          startTime: undefined,
          endTime: undefined,
        };
      }
      return {
        label: `Ca ${index + 1}`,
        startTime: undefined,
        endTime: undefined,
      };
    });
  }

  // Legacy format: JSON string
  if (typeof config !== 'string') {
    return [];
  }

  try {
    const parsed = JSON.parse(config);
    
    // New format: Array of objects with {label, startTime, endTime}
    if (Array.isArray(parsed)) {
      if (parsed.length > 0 && typeof parsed[0] === "object" && parsed[0] !== null) {
        // Check if it's actually an object format (has properties other than just being an object)
        const firstItem = parsed[0] as Record<string, unknown>;
        // Check for both "label" and "Label" (case-insensitive)
        const hasLabelProperty = "label" in firstItem || "Label" in firstItem;
        
        if (hasLabelProperty) {
          // More lenient filter: accept any object with label property (even if label is empty)
          const filtered = parsed
            .map((item, originalIndex) => {
              // Check if item is valid object
              if (typeof item !== "object" || item === null) {
                return null;
              }
              
              const obj = item as Record<string, unknown>;
              
              // Extract label - handle both "label" and "Label" (case-insensitive)
              let label: string;
              const labelValue = obj.label || obj.Label;
              if (labelValue && typeof labelValue === "string") {
                label = labelValue.trim() || `Ca ${originalIndex + 1}`;
              } else {
                label = `Ca ${originalIndex + 1}`;
              }
              
              // Extract times - handle both "startTime"/"StartTime" and "endTime"/"EndTime" (case-insensitive)
              const startTimeValue = obj.startTime || obj.StartTime;
              const endTimeValue = obj.endTime || obj.EndTime;
              const startTime = (startTimeValue && typeof startTimeValue === "string" && startTimeValue.trim()) 
                ? startTimeValue.trim() 
                : undefined;
              const endTime = (endTimeValue && typeof endTimeValue === "string" && endTimeValue.trim()) 
                ? endTimeValue.trim() 
                : undefined;
              
              const result: ShiftEntry = { label };
              if (startTime) result.startTime = startTime;
              if (endTime) result.endTime = endTime;
              return result;
            })
            .filter((item): item is ShiftEntry => item !== null);
          
          logger.debug("MasterPostTable", "PARSE_SHIFT_CONFIG_SUCCESS", {
            totalShifts: parsed.length,
            processedShifts: filtered.length,
            shifts: filtered.map(s => ({ label: s.label, startTime: s.startTime, endTime: s.endTime })),
          });
          
          return filtered;
        }
      }
      
      // Old format: Array of strings (labels only)
      return parsed
        .filter((label): label is string => typeof label === "string")
        .map((label) => ({
          label,
          startTime: undefined,
          endTime: undefined,
        }));
    }

    // Legacy object format
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const rawLabels = (parsed as { labels?: unknown }).labels;
      if (Array.isArray(rawLabels)) {
        return rawLabels
          .filter((label): label is string => typeof label === "string")
          .map((label) => ({
            label,
            startTime: undefined,
            endTime: undefined,
          }));
      }

      const rawShifts = (parsed as { shifts?: unknown }).shifts;
      if (Array.isArray(rawShifts)) {
        return rawShifts
          .filter((label): label is string => typeof label === "string")
          .map((label) => ({
            label,
            startTime: undefined,
            endTime: undefined,
          }));
      }
    }
  } catch (error) {
    logger.warn("MasterPostTable", "SHIFT_CONFIG_PARSE_FAILED", error);
  }
  return [];
};

// Format shift times for display
// Handles both JSON string (legacy) and native array (new format)
const formatShiftTimes = (shiftConfig?: string | ShiftEntry[] | null): string => {
  if (!shiftConfig) {
    return "Chưa cấu hình";
  }
  if (typeof shiftConfig === "string" && !shiftConfig.trim()) {
    return "Chưa cấu hình";
  }

  try {
    const shifts = parseShiftConfig(shiftConfig);
    
    if (shifts.length === 0) {
      return "Chưa cấu hình";
    }

    const formatted = shifts
      .map((shift) => {
        if (shift.startTime && shift.endTime && shift.startTime.trim() && shift.endTime.trim()) {
          // Format: "06:00 - 08:00 (Sáng)" instead of "Sáng: 06:00-08:00"
          return shift.label && shift.label.trim()
            ? `${shift.startTime} - ${shift.endTime} (${shift.label})`
            : `${shift.startTime} - ${shift.endTime}`;
        }
        return shift.label || `Ca ${shifts.indexOf(shift) + 1}`;
      })
      .join(", ");
    
    logger.debug("MasterPostTable", "FORMAT_SHIFT_TIMES_SUCCESS", {
      shiftCount: shifts.length,
      formattedString: formatted,
    });
    
    return formatted;
  } catch (error) {
    logger.warn("MasterPostTable", "FORMAT_SHIFT_TIMES_FAILED", { error, shiftConfig });
    return "Lỗi hiển thị";
  }
};

export function MasterPostTable(props: MasterPostTableProps) {
  const { type, onSelectPost, canManage = true } = props;
  const { posts: allPosts, loading, error } = useMasterPosts(type ? { type } : undefined);
  const queryClient = useQueryClient();
  const TEXT = VI_POLICE_TEXT.roster.postTable;
  const ACTIONS = VI_POLICE_TEXT.common.actions;
  const EMPTY = VI_POLICE_TEXT.common.empty;

  // Normalize type to string key for query key consistency
  const typeKey = Array.isArray(type) ? type.sort().join(',') : type;
  
  // Client-side filtering to ensure strict type matching
  // This is a safety net in case the API doesn't filter correctly
  const posts = useMemo(() => {
    if (!type) {
      // No type filter - return all (should not happen in tabbed interface)
      return allPosts;
    }
    
    if (Array.isArray(type)) {
      // Filter to only include posts that match any of the types in the array
      return allPosts.filter((post) => {
        const postType = post.type as PostType;
        return type.includes(postType);
      });
    } else {
      // Filter to only include posts that match the exact type
      // Special handling: TRAFFIC tab should also show B_PLUS and B_REGULAR (which are classified TRAFFIC posts)
      return allPosts.filter((post) => {
        const postType = post.type as string;
        const filterType = type as string;
        
        // If filtering by TRAFFIC, also include B_PLUS and B_REGULAR (these are classified TRAFFIC posts)
        if (filterType === 'TRAFFIC' || filterType === PostType.TRAFFIC) {
          return postType === 'TRAFFIC' || 
                 postType === 'B_PLUS' || 
                 postType === 'B_REGULAR';
        }
        
        // For other types, use strict equality
        return postType === filterType;
      });
    }
  }, [allPosts, type]);
  
  const reorderMutation = useMutation({
    mutationFn: (payload: ReorderPayload) =>
      masterPostService.reorderPosts(payload.reorderedPosts),
    onMutate: async ({ reorderedPosts }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.masterPosts });
      const previousPosts = queryClient.getQueryData<MasterPost[]>(
        [...QUERY_KEYS.masterPosts, { type: typeKey }],
      );
      queryClient.setQueryData([...QUERY_KEYS.masterPosts, { type: typeKey }], reorderedPosts);
      return { previousPosts };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousPosts) {
        queryClient.setQueryData([...QUERY_KEYS.masterPosts, { type: typeKey }], context.previousPosts);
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
      {error ? (
        <p className="mb-3 text-xs text-rose-600">{error}</p>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        {loading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-12 w-full" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Không có dữ liệu
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-[#0f2740] text-[11px] font-semibold uppercase tracking-wider text-white">
              <tr>
                <th className="px-4 py-3 text-center">{TEXT.columns.order}</th>
                <th className="px-4 py-3 text-left">{TEXT.columns.name}</th>
                {/* Show "Phân loại" column only for TRAFFIC tab */}
                {type === PostType.TRAFFIC && (
                  <th className="px-4 py-3 text-center">PHÂN LOẠI</th>
                )}
                <th className="px-4 py-3 text-left">
                  {TEXT.columns.description}
                </th>
                <th className="px-4 py-3 text-left">
                  THỜI GIAN CA TRỰC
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
                    {/* Show classification badge only for TRAFFIC tab */}
                    {type === PostType.TRAFFIC && (
                      <td className="px-4 py-3 text-center">
                        {/* Check category field first (from backend), then fallback to type */}
                        {post.category === "B_PLUS" || post.type === "B_PLUS" ? (
                          <Badge className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                            B+
                          </Badge>
                        ) : post.category === "B_REGULAR" || post.type === "B_REGULAR" ? (
                          <Badge className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                            B
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 text-left text-slate-600">
                      <span className="block max-w-3xl">
                        {post.description ?? EMPTY.description}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-left text-slate-600">
                      <span className="text-xs font-medium leading-relaxed" title={typeof post.shiftConfig === "string" ? post.shiftConfig : "Không có cấu hình"}>
                        {formatShiftTimes(post.shiftConfig)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {post.managingTeamName ? (
                        <Badge className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {(() => {
                            // Remove duplicate "Tổ" prefix (e.g., "Tổ Tổ 4" -> "Tổ 4")
                            let normalized = post.managingTeamName.trim();
                            // Replace multiple "Tổ" at the start with single "Tổ"
                            normalized = normalized.replace(/^(Tổ\s+)+/i, "Tổ ");
                            return normalized;
                          })()}
                        </Badge>
                      ) : (
                        <span className="text-xs font-semibold text-orange-600">
                          Chưa phân công
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {isSaving && (
                          <span className="text-xs text-slate-400">
                            Đang lưu...
                          </span>
                        )}
                        {canManage && (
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
                        )}
                        {canManage && onSelectPost ? (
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
