"use client";

import { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, FileSpreadsheet, Car, CheckCircle, Wrench, XCircle, Edit, Trash2, History } from "lucide-react";
import { useVehicles } from "@/hooks/useVehicles";
import { useTeams } from "@/hooks/useTeams";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tag, Badge as AntBadge } from "antd";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, Popconfirm } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { Vehicle, VehicleType, VehicleStatus } from "@/types";
import { vehicleService } from "@/services/vehicleService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { cn } from "@/utils/cn";
import { canManageMasterData } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";

const VehicleFormDialog = dynamic(
  () => import("./vehicle-form-dialog").then((module) => module.VehicleFormDialog),
  { ssr: false },
);

const VehicleImportDialog = dynamic(
  () => import("./vehicle-import-dialog").then((module) => module.VehicleImportDialog),
  { ssr: false },
);

const VEHICLE_TYPE_OPTIONS: { value: VehicleType | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "CAR", label: "Ô tô" },
  { value: "MOTORBIKE", label: "Mô tô" },
  { value: "TRUCK", label: "Xe tải" },
  { value: "SPECIAL", label: "Xe đặc chủng" },
];

const STATUS_OPTIONS: { value: VehicleStatus | "ALL" | "LIQUIDATED"; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "READY", label: "Sẵn sàng" },
  { value: "MAINTENANCE", label: "Bảo trì" },
  { value: "BROKEN", label: "Hỏng" },
  { value: "LIQUIDATED", label: "Thanh lý" },
];

// Vehicle Stats Component
type VehicleStatsProps = {
  vehicles: Vehicle[];
  loading: boolean;
};

function VehicleStats({ vehicles, loading }: VehicleStatsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="space-y-3 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
          </Card>
        ))}
      </div>
    );
  }

  const total = vehicles.length;
  const ready = vehicles.filter((v) => v.status === "READY").length;
  const maintenance = vehicles.filter((v) => v.status === "MAINTENANCE").length;
  const brokenOrLiquidated = vehicles.filter(
    (v) => v.status === "BROKEN" || (v as any).status === "LIQUIDATED"
  ).length;

  const stats = [
    {
      label: "Tổng số",
      value: total,
      icon: Car,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50",
      borderColor: "border-blue-200",
    },
    {
      label: "Sẵn sàng",
      value: ready,
      icon: CheckCircle,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
      borderColor: "border-emerald-200",
    },
    {
      label: "Bảo trì",
      value: maintenance,
      icon: Wrench,
      iconColor: "text-orange-600",
      iconBg: "bg-orange-50",
      borderColor: "border-orange-200",
    },
    {
      label: "Thanh lý/Hỏng",
      value: brokenOrLiquidated,
      icon: XCircle,
      iconColor: "text-red-600",
      iconBg: "bg-red-50",
      borderColor: "border-red-200",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className={cn("p-4 border-2 transition-all hover:shadow-md", stat.borderColor)}>
            <div className="flex items-start gap-3">
              <div className={cn("rounded-lg p-2.5", stat.iconBg)}>
                <Icon className={cn("h-5 w-5", stat.iconColor)} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {stat.value}
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function VehiclesPage() {
  const queryClient = useQueryClient();
  const currentRole = useAuthStore((state) => state.user?.role);
  const canManage = canManageMasterData(currentRole);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<VehicleType | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "ALL" | "LIQUIDATED">("ALL");
  const [teamFilter, setTeamFilter] = useState<string | "ALL">("ALL");
  const [teamFilterOpened, setTeamFilterOpened] = useState(false);

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  const shouldLoadTeams = teamFilterOpened || teamFilter !== "ALL" || isDialogOpen;
  const { teams, loading: teamsLoading } = useTeams({ enabled: shouldLoadTeams });
  const { vehicles, loading, error } = useVehicles();

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => vehicleService.deleteVehicle(id),
    onSuccess: () => {
      showToast.success(MESSAGES.SUCCESS.DELETE);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.vehicles] });
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  // Filter vehicles
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      // Search filter (plateNumber or description)
      if (search.trim()) {
        const searchLower = search.toLowerCase();
        const plateNumberMatch = vehicle.plateNumber?.toLowerCase().includes(searchLower);
        const descriptionMatch = vehicle.description?.toLowerCase().includes(searchLower);
        if (!plateNumberMatch && !descriptionMatch) {
          return false;
        }
      }

      // Type filter
      if (typeFilter !== "ALL" && vehicle.type !== typeFilter) {
        return false;
      }

      // Status filter
      if (statusFilter !== "ALL") {
        if (statusFilter === "LIQUIDATED") {
          // Handle liquidated status (if exists in backend)
          if ((vehicle as any).status !== "LIQUIDATED") {
            return false;
          }
        } else if (vehicle.status !== statusFilter) {
          return false;
        }
      }

      // Team filter
      if (teamFilter !== "ALL" && vehicle.teamId !== teamFilter) {
        return false;
      }

      return true;
    });
  }, [vehicles, search, typeFilter, statusFilter, teamFilter]);

  const handleDelete = (vehicle: Vehicle) => {
    if (
      window.confirm(
        `Xác nhận xóa phương tiện "${vehicle.plateNumber}"? Hành động này không thể hoàn tác.`
      )
    ) {
      deleteMutation.mutate(vehicle.id);
    }
  };

  const handleEdit = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setDialogMode("edit");
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedVehicle(null);
    setDialogMode("create");
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedVehicle(null);
  };

  const handleDialogSuccess = () => {
    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.vehicles] });
    handleDialogClose();
  };

  // Table columns
  const columns: ColumnsType<Vehicle> = [
    {
      title: "STT",
      dataIndex: "index",
      key: "index",
      width: 60,
      align: "center",
      render: (_: any, __: Vehicle, index: number) => index + 1,
    },
    {
      title: "Thông tin xe",
      key: "vehicleInfo",
      width: 250,
      render: (_: any, record: Vehicle) => (
        <div className="space-y-1">
          <div className="inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-1.5">
            <span className="font-semibold text-white text-sm">
              {record.plateNumber}
            </span>
          </div>
          {record.description && (
            <div className="text-xs text-slate-500 mt-1">{record.description}</div>
          )}
        </div>
      ),
    },
    {
      title: "Loại",
      dataIndex: "type",
      key: "type",
      width: 120,
      align: "center",
      render: (type: VehicleType) => {
        const typeConfig: Record<VehicleType, { label: string; color: string }> = {
          CAR: { label: "Ô tô", color: "blue" },
          MOTORBIKE: { label: "Mô tô", color: "cyan" },
          TRUCK: { label: "Xe tải", color: "purple" },
          SPECIAL: { label: "Xe đặc chủng", color: "default" },
        };
        const config = typeConfig[type] || { label: type, color: "default" };
        return <Tag color={config.color}>{config.label}</Tag>;
      },
    },
    {
      title: "Đơn vị quản lý",
      key: "team",
      width: 150,
      render: (_: any, record: Vehicle) => (
        <span className="text-slate-700">{record.teamName || "—"}</span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 120,
      align: "center",
      render: (status: VehicleStatus) => {
        const statusConfig: Record<VehicleStatus | "LIQUIDATED", { label: string; status: "success" | "warning" | "error" | "default" }> = {
          READY: { label: "Sẵn sàng", status: "success" },
          MAINTENANCE: { label: "Bảo trì", status: "warning" },
          BROKEN: { label: "Hỏng", status: "error" },
          LIQUIDATED: { label: "Thanh lý", status: "error" },
        };
        const config = statusConfig[status as VehicleStatus | "LIQUIDATED"] || { label: status, status: "default" as const };
        return <AntBadge status={config.status} text={config.label} />;
      },
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 150,
      align: "center",
      render: (_: any, record: Vehicle) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors"
            onClick={() => {
              // TODO: Implement history view
              showToast.info(`Xem lịch sử: ${record.plateNumber}`);
            }}
            title="Xem lịch sử"
          >
            <History className="h-4 w-4" />
          </button>
          {canManage && (
            <>
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                onClick={() => handleEdit(record)}
                title="Chỉnh sửa"
              >
                <Edit className="h-4 w-4" />
              </button>
              <Popconfirm
                title="Xác nhận xóa"
                description={`Bạn có chắc chắn muốn xóa phương tiện "${record.plateNumber}"?`}
                onConfirm={() => handleDelete(record)}
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                  title="Xóa"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Popconfirm>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <VehicleStats vehicles={vehicles} loading={loading} />

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Tìm biển số/tên xe
            </label>
            <Input
              placeholder="Tìm biển số/tên xe..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9"
            />
          </div>

          {/* Type Filter */}
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Loại xe
            </label>
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as VehicleType | "ALL")}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VEHICLE_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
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
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as VehicleStatus | "ALL" | "LIQUIDATED")}>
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

          {/* Team Filter */}
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Đơn vị/Tổ
            </label>
            <Select
              value={teamFilter}
              onValueChange={setTeamFilter}
              onOpenChange={(open) => {
                if (open) setTeamFilterOpened(true);
              }}
              disabled={teamFilterOpened && teamsLoading}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                {teams.map((team) => (
                  <SelectItem key={team.id} value={team.id}>
                    {team.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Clear Filters */}
          {(search.trim() ||
            typeFilter !== "ALL" ||
            statusFilter !== "ALL" ||
            teamFilter !== "ALL") && (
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
                  setTeamFilter("ALL");
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
              Quản lý phương tiện
            </p>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Danh sách Phương tiện
              </h3>
              <p className="text-sm text-slate-500">
                Quản lý thông tin phương tiện và tình trạng hoạt động.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {canManage && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsImportDialogOpen(true)}
                  className="border-emerald-600 text-emerald-600 hover:bg-emerald-50"
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Nhập Excel
                </Button>
                <Button
                  onClick={handleCreate}
                  className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Thêm mới
                </Button>
              </>
            )}
          </div>
        </div>

        {error ? (
          <p className="mb-3 text-xs text-rose-600">
            Không thể tải danh sách phương tiện. Vui lòng kiểm tra kết nối và thử lại.
          </p>
        ) : null}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-10 w-full" />
            ))}
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-slate-500 shadow-sm">
            {vehicles.length === 0
              ? 'Chưa có phương tiện nào. Nhấn "Thêm mới" để lập hồ sơ phương tiện.'
              : "Không tìm thấy phương tiện phù hợp với bộ lọc."}
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={filteredVehicles}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} của ${total} phương tiện`,
            }}
            scroll={{ x: 800 }}
          />
        )}
      </Card>

      {/* Vehicle Form Dialog */}
      <VehicleFormDialog
        open={isDialogOpen}
        mode={dialogMode}
        vehicle={selectedVehicle}
        onClose={handleDialogClose}
        onSuccess={handleDialogSuccess}
      />

      {/* Vehicle Import Dialog */}
      <VehicleImportDialog
        open={isImportDialogOpen}
        onClose={() => setIsImportDialogOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.vehicles] });
        }}
      />
    </div>
  );
}
