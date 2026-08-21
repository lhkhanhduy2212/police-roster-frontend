"use client";

import { FileSpreadsheet } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "antd";
import type { Officer, OfficerPosition } from "@/types";
import { useOfficers } from "@/hooks/useOfficers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { OfficerFormDialog } from "./officer-form-dialog";
import { OfficerImportDialog } from "./officer-import-dialog";
import { TeamCollapseList, type Team } from "./team-collapse-list";
import { officerService } from "@/services/officerService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { getOfficerPositionLabel } from "@/constants/master-data";
import { logger } from "@/utils/logger";

const isLeader = (position: OfficerPosition): boolean => {
  return position === "CAPTAIN" || position === "TEAM_LEADER";
};

type GroupedOfficers = Record<
  string,
  { teamName: string; members: Officer[] }
>;

type OfficerTableProps = {
  searchQuery?: string;
  canManage?: boolean;
};

type ViewMode = "active" | "archived";

export function OfficerTable({ searchQuery = "", canManage = true }: OfficerTableProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("active");
  const { officers, loading, error, refresh } = useOfficers({
    status: viewMode === "active" ? "ACTIVE" : "INACTIVE",
  });

  // Log when view mode changes to ensure query refetches
  useEffect(() => {
    logger.debug("OfficerTable", "View mode changed", { viewMode });
    logger.debug("OfficerTable", "Fetching officers", { 
      status: viewMode === "active" ? "ACTIVE" : "INACTIVE",
      currentCount: officers.length,
    });
  }, [viewMode, officers.length]);
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [selectedOfficer, setSelectedOfficer] = useState<Officer | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [hardDeleteModalOpen, setHardDeleteModalOpen] = useState(false);
  const [officerToHardDelete, setOfficerToHardDelete] = useState<Officer | null>(null);

  // Filter officers based on search query
  const filteredOfficers = useMemo(() => {
    if (!searchQuery.trim()) {
      return officers;
    }

    const queryLower = searchQuery.toLowerCase().trim();
    return officers.filter((officer) => {
      // Search in full name
      const nameMatch = officer.fullName.toLowerCase().includes(queryLower);
      
      // Search in position label
      const positionLabel = getOfficerPositionLabel(officer.position);
      const positionMatch = positionLabel.toLowerCase().includes(queryLower);
      
      // Search in team name
      const teamName = officer.teamName || "";
      const teamMatch = teamName.toLowerCase().includes(queryLower);

      return nameMatch || positionMatch || teamMatch;
    });
  }, [officers, searchQuery]);

  // Group officers by teamId
  const groupedOfficers = useMemo<GroupedOfficers>(() => {
    const groups: GroupedOfficers = {};

    filteredOfficers.forEach((officer) => {
      const teamKey = officer.teamId && officer.teamId.trim() 
        ? officer.teamId 
        : "__UNASSIGNED__";
      
      const teamName = officer.teamName && officer.teamName.trim()
        ? officer.teamName
        : "Chưa phân công đơn vị";

      if (!groups[teamKey]) {
        groups[teamKey] = {
          teamName: teamName,
          members: [],
        };
      }

      groups[teamKey].members.push(officer);
    });

    // Sort members within each group by position (leaders first) and then by name
    Object.values(groups).forEach((group) => {
      group.members.sort((a, b) => {
        // Leaders first
        const aIsLeader = isLeader(a.position);
        const bIsLeader = isLeader(b.position);
        if (aIsLeader && !bIsLeader) return -1;
        if (!aIsLeader && bIsLeader) return 1;
        
        // Then by position priority
        const positionOrder: Record<OfficerPosition, number> = {
          CAPTAIN: 1,
          VICE_CAPTAIN: 2,
          TEAM_LEADER: 3,
          MEMBER: 4,
        };
        const posDiff = positionOrder[a.position] - positionOrder[b.position];
        if (posDiff !== 0) return posDiff;
        
        // Finally by name
        return a.fullName.localeCompare(b.fullName, "vi");
      });
    });

    return groups;
  }, [filteredOfficers]);

  const handleCreate = () => {
    setSelectedOfficer(null);
    setDialogMode("create");
    setDialogOpen(true);
  };

  const handleEdit = (officer: Officer) => {
    setSelectedOfficer(officer);
    setDialogMode("edit");
    setDialogOpen(true);
  };

  const closeDialog = () => setDialogOpen(false);
  const handleSuccess = () => {
    // Invalidate both active and inactive queries
    // Query keys are ["officers", "ACTIVE"] and ["officers", "INACTIVE"]
    queryClient.invalidateQueries({ 
      queryKey: QUERY_KEYS.officers,
      exact: false, // This will match all queries starting with ["officers"]
    });
    refresh();
  };

  // Soft Delete (for Active view)
  const softDeleteMutation = useMutation({
    mutationFn: async (id: string) => {
      logger.debug("OfficerTable", "Calling DELETE /api/officers (soft delete)", { id });
      await officerService.deleteOfficer(id);
      logger.debug("OfficerTable", "Soft delete API call completed");
    },
    onSuccess: async () => {
      logger.debug("OfficerTable", "Soft delete successful, invalidating queries");
      showToast.success(MESSAGES.SUCCESS.DELETE);
      // Invalidate and refetch both active and inactive queries
      // This ensures the officer appears in INACTIVE view immediately
      await queryClient.invalidateQueries({ 
        queryKey: QUERY_KEYS.officers,
        exact: false, // This will match all queries starting with ["officers"]
      });
      logger.debug("OfficerTable", "Queries invalidated, refetching");
      // Refetch both ACTIVE and INACTIVE queries to ensure data is up to date
      await Promise.all([
        queryClient.refetchQueries({ queryKey: [...QUERY_KEYS.officers, "ACTIVE"] }),
        queryClient.refetchQueries({ queryKey: [...QUERY_KEYS.officers, "INACTIVE"] }),
      ]);
      logger.debug("OfficerTable", "Queries refetched, refreshing current view");
      // Also refresh current view
      await refresh();
      logger.debug("OfficerTable", "Soft delete process completed");
    },
    onError: (error) => {
      logger.error("OfficerTable", "Soft delete error", error);
      showApiError(error);
    },
  });

  // Hard Delete (for Archived view)
  const hardDeleteMutation = useMutation({
    mutationFn: (id: string) => officerService.hardDeleteOfficer(id),
    onSuccess: () => {
      showToast.success("Đã xóa vĩnh viễn cán bộ.");
      // Invalidate both active and inactive queries
      // Query keys are ["officers", "ACTIVE"] and ["officers", "INACTIVE"]
      queryClient.invalidateQueries({ 
        queryKey: QUERY_KEYS.officers,
        exact: false, // This will match all queries starting with ["officers"]
      });
      refresh();
      setHardDeleteModalOpen(false);
      setOfficerToHardDelete(null);
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: (id: string) => officerService.reactivateOfficer(id),
    onSuccess: () => {
      showToast.success(MESSAGES.SUCCESS.UPDATE);
      // Invalidate both active and inactive queries
      // Query keys are ["officers", "ACTIVE"] and ["officers", "INACTIVE"]
      queryClient.invalidateQueries({ 
        queryKey: QUERY_KEYS.officers,
        exact: false, // This will match all queries starting with ["officers"]
      });
      refresh();
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  // Handle delete based on view mode
  const handleDelete = (officer: Officer) => {
    if (viewMode === "active") {
      // Soft Delete for Active view
      if (
        window.confirm(
          `Xác nhận vô hiệu hóa cán bộ "${officer.fullName}"? Hành động này có thể hoàn tác.`,
        )
      ) {
        softDeleteMutation.mutate(officer.id);
      }
    } else {
      // Hard Delete for Archived view - show confirmation modal
      setOfficerToHardDelete(officer);
      setHardDeleteModalOpen(true);
    }
  };

  const handleConfirmHardDelete = () => {
    if (officerToHardDelete) {
      hardDeleteMutation.mutate(officerToHardDelete.id);
    }
  };

  const handleCancelHardDelete = () => {
    setHardDeleteModalOpen(false);
    setOfficerToHardDelete(null);
  };

  const handleUnlock = (officer: Officer) => {
    reactivateMutation.mutate(officer.id);
  };

  // Convert groupedOfficers to Team[] format for TeamCollapseList
  const teams: Team[] = useMemo(() => {
    return Object.entries(groupedOfficers).map(([teamKey, group]) => ({
      id: teamKey,
      name: group.teamName,
      officers: group.members,
    }));
  }, [groupedOfficers]);

  if (loading) {
    return (
      <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-10 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
              Quản lý nhân sự
            </p>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Danh sách Cán bộ
              </h3>
              <p className="text-sm text-slate-500">
                Quản lý thông tin cán bộ, cấp bậc và phân công đơn vị.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {canManage && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setImportDialogOpen(true)}
                className="border-emerald-600 text-emerald-600 hover:bg-emerald-50"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Nhập Excel
              </Button>
            )}
            {canManage && viewMode === "active" && (
              <Button
                onClick={handleCreate}
                className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
              >
                Thêm mới
              </Button>
            )}
          </div>
        </div>

        {/* View Mode Toggle */}
        <div className="mt-4 flex gap-2">
          <Button
            type="button"
            variant={viewMode === "active" ? "primary" : "outline"}
            onClick={() => setViewMode("active")}
            className={
              viewMode === "active"
                ? "bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
                : ""
            }
          >
            Cán bộ đang hoạt động
          </Button>
          <Button
            type="button"
            variant={viewMode === "archived" ? "primary" : "outline"}
            onClick={() => setViewMode("archived")}
            className={
              viewMode === "archived"
                ? "bg-slate-600 hover:bg-slate-700 text-white"
                : ""
            }
          >
            Cán bộ đã lưu trữ
          </Button>
        </div>

        {error ? (
          <p className="mt-3 text-xs text-rose-600">
            Không thể tải danh sách cán bộ. Vui lòng kiểm tra kết nối và thử lại.
          </p>
        ) : null}

        <div className="mt-5">
          {error ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-rose-600 shadow-sm">
              {error}
            </div>
          ) : teams.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-slate-500 shadow-sm">
              Chưa có cán bộ nào. Nhấn "Thêm mới" để lập hồ sơ cán bộ.
            </div>
          ) : (
            <TeamCollapseList
              teams={teams}
              onEditOfficer={handleEdit}
              onLockOfficer={canManage && viewMode === "active" ? handleDelete : undefined}
              onDeleteOfficer={canManage && viewMode === "archived" ? handleDelete : undefined}
              onUnlockOfficer={canManage && viewMode === "archived" ? handleUnlock : undefined}
              isLocking={softDeleteMutation.isPending}
              isDeleting={hardDeleteMutation.isPending}
              isUnlocking={reactivateMutation.isPending}
              viewMode={viewMode}
            />
          )}
        </div>
      </Card>
      <OfficerFormDialog
        open={dialogOpen}
        mode={dialogMode}
        officer={selectedOfficer}
        onClose={closeDialog}
        onSuccess={handleSuccess}
      />
      <OfficerImportDialog
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
        onSuccess={() => {
          refresh();
        }}
      />

      {/* Hard Delete Confirmation Modal */}
      <Modal
        open={hardDeleteModalOpen}
        onOk={handleConfirmHardDelete}
        onCancel={handleCancelHardDelete}
        okText="Xóa vĩnh viễn"
        cancelText="Hủy"
        okButtonProps={{
          danger: true,
          loading: hardDeleteMutation.isPending,
        }}
        title="Xác nhận xóa vĩnh viễn"
        destroyOnHidden
      >
        <div className="py-4">
          <p className="text-base text-slate-700 mb-2">
            Bạn có chắc chắn muốn xóa vĩnh viễn cán bộ{" "}
            <strong className="text-red-600">
              "{officerToHardDelete?.fullName}"
            </strong>
            ?
          </p>
          <p className="text-sm text-red-600 font-semibold">
            ⚠️ Hành động này không thể hoàn tác. Dữ liệu sẽ bị xóa vĩnh viễn khỏi hệ thống.
          </p>
        </div>
      </Modal>
    </>
  );
}
