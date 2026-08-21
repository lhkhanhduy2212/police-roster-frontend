"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupportTool, SupportToolType, SupportToolStatus } from "@/types";
import { SupportToolTable } from "@/components/features/management/support-tool-table";
import { SupportToolStats } from "@/components/features/management/support-tool-stats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supportToolService } from "@/services/supportToolService";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { App } from "antd";
import { logger } from "@/utils/logger";
import { STORAGE_LOCATIONS } from "@/constants/master-data";
import { getWarehouseLabel } from "@/constants/mappings";
import { canManageMasterData } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";

const SupportToolFormDialog = dynamic(
  () =>
    import("@/components/features/management/support-tool-form-dialog").then(
      (module) => module.SupportToolFormDialog,
    ),
  { ssr: false },
);

const SupportToolImportDialog = dynamic(
  () =>
    import("@/components/features/management/support-tool-import-dialog").then(
      (module) => module.SupportToolImportDialog,
    ),
  { ssr: false },
);

const AssignToolDialog = dynamic(
  () =>
    import("@/components/features/management/assign-tool-dialog").then(
      (module) => module.AssignToolDialog,
    ),
  { ssr: false },
);

const TOOL_TYPE_OPTIONS: { value: SupportToolType | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "GUN", label: "Súng" },
  { value: "RADIO", label: "Bộ đàm" },
  { value: "CAMERA", label: "Camera" },
  { value: "TRUCK_SCALE", label: "Cân trọng tải" },
  { value: "ALCOHOL_METER", label: "Máy đo nồng độ cồn" },
  { value: "SPEED_GUN", label: "Máy bắn tốc độ" },
];

// Status filter options based on LocationInfo type (new backend DTO)
// These map to the status labels shown in the table
type LocationStatusFilter = "ALL" | "WAREHOUSE" | "OFFICER" | "CHECKPOINT" | "MAINTENANCE" | "BROKEN";

const STATUS_OPTIONS: { value: LocationStatusFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "WAREHOUSE", label: "Sẵn sàng" },
  { value: "OFFICER", label: "Đã cấp phát" },
  { value: "CHECKPOINT", label: "Biên chế tại chốt" },
  { value: "MAINTENANCE", label: "Bảo trì/Hỏng" },
  { value: "BROKEN", label: "Hỏng" },
];

export default function ToolsPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const currentRole = useAuthStore((state) => state.user?.role);
  const canManage = canManageMasterData(currentRole);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<SupportToolType | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<LocationStatusFilter>("ALL");
  const [storageFilter, setStorageFilter] = useState<string>("ALL");
  
  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [selectedTool, setSelectedTool] = useState<SupportTool | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [toolToAssign, setToolToAssign] = useState<SupportTool | null>(null);

  // Fetch tools
  const {
    data: tools = [],
    isLoading,
    error,
  } = useQuery<SupportTool[]>({
    queryKey: ["support-tools"],
    queryFn: () => supportToolService.getSupportTools(),
  });

  // Handle revoke tool (return to warehouse)
  const handleRevoke = async (tool: SupportTool) => {
    try {
      const updatedTool = await supportToolService.revokeTool(tool.id);
      
      // Update only the modified row in the table state (no full reload)
      queryClient.setQueryData<SupportTool[]>(["support-tools"], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map((t) =>
          t.id === tool.id
            ? { 
                ...t, 
                ...updatedTool, 
                currentLocationInfo: (updatedTool as any).currentLocationInfo || {
                  type: "WAREHOUSE" as const,
                  label: updatedTool.storageLocation || "Kho lưu trữ",
                  id: updatedTool.id,
                }
              }
            : t
        );
      });
      
      message.success("Đã thu hồi về kho");
    } catch (error) {
      logger.error("ToolsPage", "Failed to revoke tool", error);
      showApiError(error);
    }
  };

  // Use STORAGE_LOCATIONS constant for dropdown options to ensure consistency
  // This prevents showing duplicate values like "KHO_THIET_BI" and "Kho Thiết Bị"
  // Note: Filter will still work with actual database values, but dropdown only shows standardized options
  const storageLocations = STORAGE_LOCATIONS;

  // Filter tools
  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      // Search filter (Serial Number)
      if (search.trim()) {
        const searchLower = search.toLowerCase();
        if (
          !tool.serialNumber.toLowerCase().includes(searchLower) &&
          !tool.name?.toLowerCase().includes(searchLower)
        ) {
          return false;
        }
      }

      // Type filter
      if (typeFilter !== "ALL" && tool.type !== typeFilter) {
        return false;
      }

      // Status filter - based on LocationInfo type if available, otherwise use legacy status
      if (statusFilter !== "ALL") {
        const toolWithLocation = tool as SupportTool & { 
          currentLocationInfo?: { type: "WAREHOUSE" | "OFFICER" | "CHECKPOINT" } | null 
        };
        
        // Priority: Use currentLocationInfo.type if available
        if (toolWithLocation.currentLocationInfo?.type) {
          if (statusFilter !== toolWithLocation.currentLocationInfo.type) {
            return false;
          }
        } else {
          // Fallback: Map legacy status to LocationInfo type
          const legacyStatusMap: Record<SupportToolStatus, LocationStatusFilter> = {
            READY: "WAREHOUSE",
            IN_USE: "OFFICER",
            ISSUED: "OFFICER",
            MAINTENANCE: "MAINTENANCE",
            BROKEN: "BROKEN",
          };
          
          const mappedStatus = legacyStatusMap[tool.status];
          if (mappedStatus !== statusFilter) {
            return false;
          }
        }
      }

      // Storage filter - normalize both values before comparison
      // Backend may return enum keys (e.g., "KHO_VU_KHI") or display labels (e.g., "Kho Vũ Khí")
      // Filter dropdown uses display labels, so we need to normalize tool.storageLocation
      if (storageFilter !== "ALL") {
        const normalizedToolLocation = getWarehouseLabel(tool.storageLocation);
        if (normalizedToolLocation !== storageFilter) {
        return false;
        }
      }

      return true;
    });
  }, [tools, search, typeFilter, statusFilter, storageFilter]);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => {
      const idString = String(id);
      return supportToolService.deleteSupportTool(idString);
    },
    onSuccess: () => {
      showToast.success(MESSAGES.SUCCESS.DELETE);
      queryClient.invalidateQueries({ queryKey: ["support-tools"] });
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const handleDelete = (tool: SupportTool) => {
    if (
      window.confirm(
        `Xác nhận xóa công cụ hỗ trợ "${tool.name || tool.serialNumber}"? Hành động này không thể hoàn tác.`,
      )
    ) {
      deleteMutation.mutate(tool.id);
    }
  };

  const handleEdit = (tool: SupportTool) => {
    setSelectedTool(tool);
    setDialogMode("edit");
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedTool(null);
    setDialogMode("create");
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedTool(null);
  };

  const handleDialogSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["support-tools"] });
    handleDialogClose();
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <SupportToolStats tools={tools} loading={isLoading} />

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Tìm số Serial
            </label>
            <Input
              placeholder="Tìm số Serial..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9"
            />
          </div>

          {/* Type Filter */}
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Loại
            </label>
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as SupportToolType | "ALL")}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOOL_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Storage Filter */}
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Kho
            </label>
            <Select value={storageFilter} onValueChange={setStorageFilter}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                {storageLocations.map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Trạng thái
            </label>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as LocationStatusFilter)}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Clear Filters */}
          {(search.trim() ||
            typeFilter !== "ALL" ||
            statusFilter !== "ALL" ||
            storageFilter !== "ALL") && (
            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => {
                  setSearch("");
                  setTypeFilter("ALL");
                  setStatusFilter("ALL");
                  setStorageFilter("ALL");
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <SupportToolTable
        tools={filteredTools}
        loading={isLoading}
        error={error ? "Không thể tải danh sách công cụ hỗ trợ. Vui lòng kiểm tra kết nối và thử lại." : null}
        onEdit={canManage ? handleEdit : undefined}
        onDelete={canManage ? handleDelete : undefined}
        onCreate={canManage ? handleCreate : undefined}
        onImport={canManage ? () => setIsImportDialogOpen(true) : undefined}
        onQuickAssign={
          canManage
            ? (tool) => {
                setToolToAssign(tool);
                setIsAssignDialogOpen(true);
              }
            : undefined
        }
        onViewHistory={(tool) => {
          // TODO: Implement history view dialog
          showToast.info(`Xem lịch sử: ${tool.name || tool.serialNumber}`);
        }}
        onRevoke={canManage ? handleRevoke : undefined}
      />

      {/* Support Tool Form Dialog */}
      <SupportToolFormDialog
        open={isDialogOpen}
        mode={dialogMode}
        tool={selectedTool}
        onClose={handleDialogClose}
        onSuccess={handleDialogSuccess}
      />

      {/* Support Tool Import Dialog */}
      <SupportToolImportDialog
        open={isImportDialogOpen}
        onClose={() => setIsImportDialogOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["support-tools"] });
        }}
      />

      {/* Assign Tool Dialog */}
      <AssignToolDialog
        open={isAssignDialogOpen}
        tool={toolToAssign}
        onClose={() => {
          setIsAssignDialogOpen(false);
          setToolToAssign(null);
        }}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["support-tools"] });
        }}
      />
    </div>
  );
}
