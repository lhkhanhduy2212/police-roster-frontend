"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeams } from "@/hooks/useTeams";
import { useOfficers } from "@/hooks/useOfficers";
import type { Team } from "@/types";
import { teamService } from "@/services/teamService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState } from "react";

type TeamTableProps = {
  onSelectTeam?: (team: Team) => void;
  canManage?: boolean;
};

export function TeamTable(props: TeamTableProps = {}) {
  const { onSelectTeam, canManage = true } = props;
  const { teams, loading, error } = useTeams();
  const { officers } = useOfficers();
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<Team | null>(null);

  // Calculate member count for each team
  const teamsWithMemberCount = useMemo(() => {
    return teams.map((team) => {
      const memberCount = officers.filter(
        (officer) => officer.teamId === team.id && officer.status === "ACTIVE"
      ).length;
      return {
        ...team,
        memberCount,
      };
    });
  }, [teams, officers]);

  const deleteMutation = useMutation({
    mutationFn: (team: Team) => teamService.deleteTeam(team.id),
    onSuccess: (_data, deletedTeam) => {
      logger.info("MANAGEMENT", "TEAM_DELETED", {
        id: deletedTeam.id,
        name: deletedTeam.name,
      });
      showToast.success(MESSAGES.SUCCESS.DELETE);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.officers });
      setDeleteDialogOpen(false);
      setTeamToDelete(null);
    },
    onError: (error) => {
      logger.error("MANAGEMENT", "TEAM_DELETE_FAILED", error);
      showApiError(error);
    },
  });

  const handleDeleteClick = (team: Team) => {
    setTeamToDelete(team);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (teamToDelete) {
      deleteMutation.mutate(teamToDelete);
    }
  };

  const isDeleting = deleteMutation.isPending;

  if (loading) {
    return (
      <Card className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md">
        <div className="p-6">
          <Skeleton className="h-10 w-full" />
          <div className="mt-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
        <p className="text-sm text-rose-600">
          Không thể tải danh sách tổ công tác. Vui lòng thử lại.
        </p>
      </Card>
    );
  }

  if (teams.length === 0) {
    return (
      <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
        <p className="text-sm text-slate-500">
          Chưa có tổ công tác nào. Hãy thêm tổ mới để bắt đầu.
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#0f2740] text-[11px] font-semibold uppercase tracking-wider text-white">
              <tr>
                <th className="px-6 py-3 text-left">
                  TÊN TỔ
                </th>
                <th className="px-6 py-3 text-left">
                  MÃ TỔ
                </th>
                <th className="px-6 py-3 text-center">
                  QUÂN SỐ
                </th>
                <th className="px-6 py-3 text-center">
                  THAO TÁC
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {teamsWithMemberCount.map((team, index) => {
                const rowBg = index % 2 === 0 ? "bg-white" : "bg-slate-50/60";
                return (
                  <tr
                    key={team.id}
                    className={`${rowBg} border-b border-gray-100 transition-colors hover:bg-gray-50`}
                  >
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-900">
                        {team.name}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-600">
                        {team.code || "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm text-slate-600">
                        {team.memberCount} cán bộ
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {canManage && onSelectTeam && (
                          <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100"
                            onClick={() => onSelectTeam(team)}
                            title="Chỉnh sửa tổ"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canManage && (
                          <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-40"
                            onClick={() => handleDeleteClick(team)}
                            disabled={isDeleting}
                            title="Xóa tổ"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa tổ công tác</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn xóa <strong>{teamToDelete?.name}</strong>? Các
              cán bộ thuộc tổ này sẽ chuyển về trạng thái "Chưa phân công".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {isDeleting ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

