"use client";

import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useWards } from "@/hooks/useWards";
import type { Ward } from "@/types";
import { wardService } from "@/services/wardService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import { logger } from "@/utils/logger";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";

type ReorderPayload = {
  reorderedWards: Ward[];
  ids: number[];
};

type WardTableProps = {
  onSelectWard?: (ward: Ward) => void;
  canManage?: boolean;
};

export function WardTable(props: WardTableProps = {}) {
  const { onSelectWard, canManage = true } = props;
  const { wards, loading, error } = useWards();
  const queryClient = useQueryClient();
  const ACTIONS = VI_POLICE_TEXT.common.actions;
  const EMPTY = VI_POLICE_TEXT.common.empty;

  const reorderMutation = useMutation({
    mutationFn: (payload: ReorderPayload) =>
      wardService.reorderWards(payload.ids),
    onMutate: async ({ reorderedWards }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.wards });
      const previousWards = queryClient.getQueryData<Ward[]>(
        QUERY_KEYS.wards,
      );
      queryClient.setQueryData(QUERY_KEYS.wards, reorderedWards);
      return { previousWards };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousWards) {
        queryClient.setQueryData(QUERY_KEYS.wards, context.previousWards);
      }
    },
    onSuccess: (updatedWards) => {
      if (updatedWards?.length) {
        queryClient.setQueryData(QUERY_KEYS.wards, updatedWards);
      } else {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wards });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (ward: Ward) => {
      // Backend requires UUID format, not numeric ID
      if (!ward.uuid) {
        logger.error("MANAGEMENT", "WARD_DELETE_MISSING_UUID", {
          wardId: ward.id,
          wardName: ward.name,
        });
        throw new Error(
          "Không tìm thấy UUID của phường. Vui lòng refresh trang và thử lại."
        );
      }
      return wardService.deleteWard(ward.uuid);
    },
    onSuccess: (_data, deletedWard) => {
      logger.warn("MANAGEMENT", "WARD_DELETED", {
        id: deletedWard.id,
        uuid: deletedWard.uuid,
        name: deletedWard.name,
      });
      showToast.success(MESSAGES.SUCCESS.DELETE);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wards });
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const handleMove = (index: number, direction: "up" | "down") => {
    if (reorderMutation.isPending || wards.length <= 1) {
      return;
    }
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= wards.length) {
      return;
    }

    const swapped = [...wards];
    [swapped[index], swapped[targetIndex]] = [
      swapped[targetIndex],
      swapped[index],
    ];
    const normalized = swapped.map((ward, idx) => ({
      ...ward,
      displayOrder: idx + 1,
    }));
    reorderMutation.mutate({
      reorderedWards: normalized,
      ids: normalized.map((ward) => ward.id),
    });
  };

  const handleDelete = (ward: Ward) => {
    if (
      window.confirm(
        `Bạn có chắc chắn muốn xóa phường '${ward.name}'? Hành động này không thể hoàn tác.`,
      )
    ) {
      deleteMutation.mutate(ward);
    }
  };

  const isSaving = reorderMutation.isPending || deleteMutation.isPending;

  const handleSelectWard = (ward: Ward) => {
    if (onSelectWard) {
      onSelectWard(ward);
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
            Danh sách Phường
          </h3>
          <p className="text-sm text-slate-500">
              Quản lý danh sách phường và phân công tổ công tác/BCH phụ trách.
          </p>
          </div>
        </div>
        {isSaving ? (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
            Đang lưu...
          </span>
        ) : null}
      </div>
      {error ? (
        <p className="mt-3 text-xs text-rose-600">
          Không thể tải danh sách phường. Vui lòng kiểm tra kết nối và thử lại.
        </p>
      ) : null}
      <div className="mt-5 overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-[#0f2740] text-[11px] font-semibold uppercase tracking-wider text-white">
            <tr>
              <th className="px-4 py-3 text-center">THỨ TỰ</th>
              <th className="px-4 py-3 text-left">TÊN PHƯỜNG</th>
              <th className="px-4 py-3 text-center">MÃ PHƯỜNG</th>
              <th className="px-4 py-3 text-left">GHI CHÚ</th>
              <th className="px-4 py-3 text-center">TỔ CÔNG TÁC</th>
              <th className="px-4 py-3 text-center">BCH PHỤ TRÁCH</th>
              <th className="px-4 py-3 text-center">THAO TÁC</th>
            </tr>
          </thead>
          <tbody className="text-[13px] text-slate-700">
        {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Đang tải danh sách phường...
                </td>
              </tr>
            ) : wards.length === 0 ? (
                <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Chưa có phường nào. Nhấn "+ Thêm phường mới" để bắt đầu.
                  </td>
                </tr>
              ) : (
                wards.map((ward, index) => {
                  const order = ward.displayOrder ?? index + 1;
                  const disableUp = index === 0 || isSaving;
                  const disableDown = index === wards.length - 1 || isSaving;
                const rowBg = index % 2 === 0 ? "bg-white" : "bg-slate-50/60";

                  return (
                  <tr
                    key={ward.id}
                    className={`${rowBg} border-b border-gray-100 transition-colors hover:bg-gray-50`}
                  >
                    <td className="px-4 py-3 text-center font-semibold text-slate-900">
                        {order}
                      </td>
                    <td className="px-4 py-3 text-left font-semibold text-slate-900">
                      {ward.name}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600">
                        {ward.code ?? "-"}
                      </td>
                    <td className="px-4 py-3 text-left text-slate-600">
                      <span className="block max-w-2xl">
                        {ward.description ?? EMPTY.description}
                      </span>
                      </td>
                    <td className="px-4 py-3 text-center">
                        {ward.managingTeamName ? (
                        <Badge className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                            {(() => {
                              // Remove duplicate "Tổ" prefix (e.g., "Tổ Tổ 4" -> "Tổ 4")
                              let normalized = ward.managingTeamName.trim();
                              normalized = normalized.replace(/^(Tổ\s+)+/i, "Tổ ");
                              return normalized;
                            })()}
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {EMPTY.noTeam}
                          </span>
                        )}
                      </td>
                    <td className="px-4 py-3 text-center">
                        {ward.managingBCHName ? (
                        <Badge className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                            {ward.managingBCHName}
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Chưa phân công
                          </span>
                        )}
                      </td>
                    <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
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
                          {canManage && onSelectWard ? (
                          <button
                            type="button"
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-blue-50 px-3 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                            onClick={() => handleSelectWard(ward)}
                            title={ACTIONS.edit}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Điều chỉnh
                          </button>
                        ) : null}
                        {canManage && (
                          <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-40"
                              onClick={() => handleDelete(ward)}
                              disabled={isSaving}
                            title={ACTIONS.delete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
      </div>
    </Card>
  );
}
