"use client";

import { Pencil, Trash2, FileSpreadsheet, UserPlus, History, Undo2 } from "lucide-react";
import type { SupportTool, SupportToolType, SupportToolStatus } from "@/types";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utils/cn";
import { formatHolderLocation, getStatusLabel } from "@/constants/mappings";
import { 
  renderHolderLocationColumn, 
  renderLocationStatusColumn,
  getStatusConfig,
  type LocationInfo 
} from "@/utils/table-renderers";
import { Popconfirm, Tooltip } from "antd";

const TOOL_TYPE_LABELS: Record<SupportToolType, string> = {
  GUN: "Súng",
  RADIO: "Bộ đàm",
  CAMERA: "Camera",
  TRUCK_SCALE: "Cân trọng tải",
  ALCOHOL_METER: "Máy đo nồng độ cồn",
  SPEED_GUN: "Máy bắn tốc độ",
};

// Tool type badge config (matching OfficerTable style - text only, no icons)
const TYPE_CONFIG: Record<
  SupportToolType,
  { label: string; bgColor: string; textColor: string }
> = {
  GUN: {
    label: "Súng",
    bgColor: "bg-red-100",
    textColor: "text-red-800",
  },
  RADIO: {
    label: "Bộ đàm",
    bgColor: "bg-blue-100",
    textColor: "text-blue-800",
  },
  CAMERA: {
    label: "Camera",
    bgColor: "bg-purple-100",
    textColor: "text-purple-800",
  },
  TRUCK_SCALE: {
    label: "Cân trọng tải",
    bgColor: "bg-amber-100",
    textColor: "text-amber-800",
  },
  ALCOHOL_METER: {
    label: "Máy đo nồng độ cồn",
    bgColor: "bg-green-100",
    textColor: "text-green-800",
  },
  SPEED_GUN: {
    label: "Máy bắn tốc độ",
    bgColor: "bg-indigo-100",
    textColor: "text-indigo-800",
  },
};

// Status badge config with dot indicator
const STATUS_CONFIG: Record<
  SupportToolStatus,
  { label: string; bgColor: string; textColor: string; dotColor: string }
> = {
  READY: {
    label: "Sẵn sàng",
    bgColor: "bg-green-100",
    textColor: "text-green-800",
    dotColor: "bg-green-500",
  },
  ISSUED: {
    label: "Đã cấp phát",
    bgColor: "bg-blue-100",
    textColor: "text-blue-800",
    dotColor: "bg-blue-500",
  },
  IN_USE: {
    label: "Đang sử dụng",
    bgColor: "bg-blue-100",
    textColor: "text-blue-800",
    dotColor: "bg-blue-500",
  },
  MAINTENANCE: {
    label: "Bảo trì",
    bgColor: "bg-orange-100",
    textColor: "text-orange-800",
    dotColor: "bg-orange-500",
  },
  BROKEN: {
    label: "Hỏng",
    bgColor: "bg-red-100",
    textColor: "text-red-800",
    dotColor: "bg-red-500",
  },
};

type SupportToolTableProps = {
  tools: SupportTool[];
  loading: boolean;
  error?: string | null;
  onEdit?: (tool: SupportTool) => void;
  onDelete?: (tool: SupportTool) => void;
  onCreate?: () => void;
  onImport?: () => void;
  onQuickAssign?: (tool: SupportTool) => void;
  onViewHistory?: (tool: SupportTool) => void;
  onRevoke?: (tool: SupportTool) => void;
};

export function SupportToolTable({
  tools,
  loading,
  error,
  onEdit,
  onDelete,
  onCreate,
  onImport,
  onQuickAssign,
  onViewHistory,
  onRevoke,
}: SupportToolTableProps) {
  const renderTypeBadge = (type: SupportToolType) => {
    const config = TYPE_CONFIG[type];
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
          config.bgColor,
          config.textColor,
        )}
      >
        {config.label}
      </span>
    );
  };

  /**
   * Render status badge
   * Uses LocationInfo-based status if available, otherwise falls back to tool status
   */
  const renderStatusBadge = (
    tool: SupportTool & { currentLocationInfo?: LocationInfo | null }
  ) => {
    // Priority: Use currentLocationInfo status if available
    if (tool.currentLocationInfo) {
      return renderLocationStatusColumn(tool.currentLocationInfo);
    }

    // Fallback: Use legacy status rendering
    const status = tool.status;
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.READY;
    const statusVariants: Record<SupportToolStatus, "success" | "warning" | "danger" | "neutral"> = {
      READY: "success",
      ISSUED: "neutral",
      IN_USE: "neutral",
      MAINTENANCE: "warning",
      BROKEN: "danger",
    };
    
    const displayLabel = getStatusLabel(status);
    
    return (
      <Badge variant={statusVariants[status] || "neutral"}>
        <span className={cn("h-2 w-2 rounded-full mr-1.5", config.dotColor)} />
        {displayLabel}
      </Badge>
    );
  };

  const renderDeviceInfo = (tool: SupportTool) => {
    const toolName = tool.name || TOOL_TYPE_LABELS[tool.type];
    return (
      <div className="space-y-1.5 flex flex-col items-center">
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <span className="font-semibold text-slate-900">{toolName}</span>
          {tool.md && (
            <Badge variant="neutral" className="font-bold text-xs px-2 py-0.5">
              {tool.md}
            </Badge>
          )}
        </div>
        <div className="text-xs text-slate-500 font-mono">{tool.serialNumber}</div>
      </div>
    );
  };

  /**
   * Render holder/location information (NO ICONS - Text only)
   * Uses new LocationInfo from backend DTO if available, otherwise falls back to legacy format
   */
  const renderHolderInfo = (tool: SupportTool & { currentLocationInfo?: LocationInfo | null }) => {
    // Priority: Use currentLocationInfo from new backend DTO if available
    if (tool.currentLocationInfo) {
      return renderHolderLocationColumn(tool.currentLocationInfo);
    }

    // Fallback: Use legacy formatHolderLocation for backward compatibility
    const holderInfo = formatHolderLocation(
      {
        storageLocation: tool.storageLocation,
        status: tool.status,
      },
      { includeIcon: false } // NO ICONS
    );

    // Apply text-only styling based on type (NO ICONS)
    switch (holderInfo.type) {
      case "OFFICER":
        // Blue bold text to indicate person
        return (
          <span className="font-semibold text-blue-600">
            {holderInfo.displayLabel}
          </span>
        );

      case "CHECKPOINT":
        // Deep orange text
        return (
          <span className="text-[#fa8c16] font-medium">
            {holderInfo.displayLabel}
          </span>
        );

      case "WAREHOUSE":
      default:
        // Gray secondary text for storage
        return (
          <span className="text-slate-500">
            {holderInfo.displayLabel}
          </span>
        );
    }
  };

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
              Quản lý công cụ hỗ trợ
            </p>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Danh sách Công cụ hỗ trợ
              </h3>
              <p className="text-sm text-slate-500">
                Quản lý thông tin công cụ, thiết bị ghi hình và vật tư.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {onImport && (
              <Button
                type="button"
                variant="outline"
                onClick={onImport}
                className="border-emerald-600 text-emerald-600 hover:bg-emerald-50"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Nhập Excel
              </Button>
            )}
            {onCreate && (
              <Button
                onClick={onCreate}
                className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
              >
                Thêm mới
              </Button>
            )}
          </div>
        </div>

        {error ? (
          <p className="mt-3 text-xs text-rose-600">
            Không thể tải danh sách công cụ hỗ trợ. Vui lòng kiểm tra kết nối và thử lại.
          </p>
        ) : null}

        <div className="mt-5">
          {error ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-rose-600 shadow-sm">
              {error}
            </div>
          ) : tools.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-slate-500 shadow-sm">
              Chưa có công cụ hỗ trợ nào. Nhấn "Thêm mới" để lập hồ sơ công cụ.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-[#0f2740] text-[11px] font-semibold uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-4 py-3 text-center">STT</th>
                    <th className="px-4 py-3 text-center">THÔNG TIN THIẾT BỊ</th>
                    <th className="px-4 py-3 text-center">LOẠI</th>
                    <th className="px-4 py-3 text-center">NGƯỜI GIỮ / VỊ TRÍ</th>
                    <th className="px-4 py-3 text-center">TRẠNG THÁI</th>
                    <th className="px-4 py-3 text-center">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="text-[13px] text-slate-700">
                  {tools.map((tool, index) => {
                    const order = index + 1;
                    const rowBg = index % 2 === 0 ? "bg-white" : "bg-slate-50/60";

                    return (
                      <tr
                        key={tool.id}
                        className={cn(
                          `${rowBg} border-b border-gray-100 transition-colors hover:bg-gray-50`,
                        )}
                      >
                        {/* STT */}
                        <td className="px-4 py-3 text-center font-semibold text-slate-900">
                          {order}
                        </td>

                        {/* Device Info: Name, MD, Serial */}
                        <td className="px-4 py-3 text-center">
                          {renderDeviceInfo(tool)}
                        </td>

                        {/* Loại */}
                        <td className="px-4 py-3 text-center">
                          {renderTypeBadge(tool.type)}
                        </td>

                        {/* Holder Info / Location */}
                        <td className="px-4 py-3 text-center">
                          {renderHolderInfo(tool)}
                        </td>

                        {/* Trạng thái */}
                        <td className="px-4 py-3 text-center">
                          {renderStatusBadge(tool)}
                        </td>

                        {/* Thao tác */}
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {onQuickAssign && (tool.status === "READY") && (
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                                onClick={() => onQuickAssign(tool)}
                                title="Cấp phát nhanh"
                              >
                                <UserPlus className="h-4 w-4" />
                              </button>
                            )}
                            {onRevoke && (() => {
                              const toolWithLocation = tool as SupportTool & { currentLocationInfo?: LocationInfo };
                              // Show revoke button if:
                              // 1. currentLocationInfo exists and type is NOT WAREHOUSE, OR
                              // 2. currentLocationInfo doesn't exist but status is IN_USE or ISSUED (legacy support)
                              const canRevoke = toolWithLocation.currentLocationInfo
                                ? toolWithLocation.currentLocationInfo.type !== "WAREHOUSE"
                                : (tool.status === "IN_USE" || tool.status === "ISSUED");
                              
                              if (!canRevoke) return null;
                              
                              return (
                              <Popconfirm
                                title="Thu hồi thiết bị?"
                                description="Thiết bị sẽ được trả về kho và trạng thái thành Sẵn sàng."
                                onConfirm={() => onRevoke(tool)}
                                okText="Thu hồi"
                                cancelText="Hủy"
                                okButtonProps={{ danger: true }}
                              >
                                <Tooltip title="Thu hồi về kho">
                                  <button
                                    type="button"
                                    className="flex h-8 w-8 items-center justify-center rounded-md bg-orange-50 text-orange-600 hover:bg-orange-100 transition-colors"
                                  >
                                    <Undo2 className="h-4 w-4" />
                                  </button>
                                </Tooltip>
                              </Popconfirm>
                              );
                            })()}
                            {onViewHistory && (
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors"
                                onClick={() => onViewHistory(tool)}
                                title="Lịch sử sử dụng"
                              >
                                <History className="h-4 w-4" />
                              </button>
                            )}
                            {onEdit && (
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                                onClick={() => onEdit(tool)}
                                title="Chỉnh sửa"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            {onDelete && (
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-md bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                                onClick={() => onDelete(tool)}
                                title="Xóa"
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
          )}
        </div>
      </Card>
    </>
  );
}
