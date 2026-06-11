/**
 * Ant Design Table Renderers
 * 
 * Reusable render functions for Ant Design Table columns using Value Mapper strategy.
 * These functions ensure consistent enum key to display label conversion.
 * 
 * @module utils/table-renderers
 */

import React from "react";
import { Tag, Popconfirm, Button, Tooltip, message } from "antd";
import UndoOutlined from "@ant-design/icons/UndoOutlined";
import type { ColumnsType } from "antd/es/table";
import { formatHolderLocation, getWarehouseLabel, getStatusLabel } from "@/constants/mappings";
import { logger } from "@/utils/logger";
import type { SupportTool, SupportToolStatus } from "@/types/tool";

// ============================================================================
// LOCATION INFO TYPES (New Backend DTO)
// ============================================================================

/**
 * Location information from backend DTO
 */
export interface LocationInfo {
  type: "WAREHOUSE" | "OFFICER" | "CHECKPOINT";
  label: string; // e.g., "Kho Thiết Bị", "Nguyen Van A", "Chốt B+1"
  id: string;
}

/**
 * Extended SupportTool with currentLocationInfo
 */
export interface SupportToolWithLocation extends SupportTool {
  currentLocationInfo?: LocationInfo | null;
}

// ============================================================================
// WAREHOUSE / STORAGE LOCATION RENDERER
// ============================================================================

/**
 * Render warehouse/storage location in Ant Design Table
 * Automatically converts enum keys (e.g., "KHO_VU_KHI", "KHO_THIET_BI") 
 * to display labels (e.g., "Kho Vũ Khí", "Kho Thiết Bị")
 * 
 * Supports both:
 * - Enum keys: "KHO_VU_KHI", "KHO_THIET_BI", "KHO_DON_VI", "KHO_09"
 * - Display labels: "Kho Vũ Khí", "Kho Thiết Bị", "Kho Đơn Vị", "Kho 09"
 * 
 * @example
 * const columns: ColumnsType<SupportTool> = [
 *   {
 *     title: "Kho lưu trữ",
 *     dataIndex: "storageLocation",
 *     render: renderWarehouseLocation,
 *   },
 * ];
 */
export const renderWarehouseLocation = (value: string | null | undefined): React.ReactNode => {
  if (!value || value.trim() === "") {
    return <span className="text-slate-400">—</span>;
  }
  
  // Use mapper to convert enum key to display label
  // This handles both "KHO_VU_KHI" → "Kho Vũ Khí" and "KHO_THIET_BI" → "Kho Thiết Bị"
  const displayLabel = getWarehouseLabel(value);
  
  // Check if it's a valid warehouse (enum key or known display label)
  const isWarehouse = value.startsWith("KHO_") || 
                     ["Kho Vũ Khí", "Kho Thiết Bị", "Kho Đơn Vị", "Kho 09", "Kho Phương Tiện", "Kho Tạm Giữ"].includes(value.trim());
  
  return (
    <Tag color={isWarehouse ? "blue" : "default"} className="m-0">
      {displayLabel}
    </Tag>
  );
};

// ============================================================================
// HOLDER LOCATION RENDERER (Intelligent)
// ============================================================================

/**
 * Render holder location with intelligent type detection
 * Handles Warehouse, Officer, and Checkpoint types automatically
 * 
 * @example
 * const columns: ColumnsType<SupportTool> = [
 *   {
 *     title: "Người giữ / Vị trí",
 *     render: (_, record) => renderHolderLocation(record),
 *   },
 * ];
 */
export const renderHolderLocation = (record: SupportTool): React.ReactNode => {
  const holderInfo = formatHolderLocation(
    {
      storageLocation: record.storageLocation,
      holderName: (record as SupportTool & { holderName?: string }).holderName,
      ownerName: (record as SupportTool & { ownerName?: string }).ownerName,
      status: record.status,
    },
    { includeIcon: true }
  );

  // Determine tag color based on holder type
  const tagColor = 
    holderInfo.type === "WAREHOUSE" ? "blue" :
    holderInfo.type === "OFFICER" ? "green" :
    holderInfo.type === "CHECKPOINT" ? "purple" :
    "default";

  // Handle empty or fallback values
  if (!holderInfo.displayLabel || holderInfo.displayLabel === "Kho lưu trữ") {
    return (
      <Tag color="default" className="m-0">
        {holderInfo.displayLabel}
      </Tag>
    );
  }

  return (
    <Tag color={tagColor} className="m-0">
      {holderInfo.displayLabel}
    </Tag>
  );
};

// ============================================================================
// STATUS RENDERER
// ============================================================================

/**
 * Render status with consistent label mapping
 * 
 * @example
 * const columns: ColumnsType<SupportTool> = [
 *   {
 *     title: "Trạng thái",
 *     dataIndex: "status",
 *     render: renderStatus,
 *   },
 * ];
 */
export const renderStatus = (status: SupportToolStatus | null | undefined): React.ReactNode => {
  if (!status) {
    return <span className="text-slate-400">—</span>;
  }
  
  const displayLabel = getStatusLabel(status);
  
  // Status color mapping
  const statusColors: Record<SupportToolStatus, string> = {
    READY: "success",
    BROKEN: "error",
    ISSUED: "processing",
    IN_USE: "processing",
    MAINTENANCE: "warning",
  };

  return (
    <Tag color={statusColors[status] || "default"} className="m-0">
      {displayLabel}
    </Tag>
  );
};

// ============================================================================
// COMPLETE TABLE COLUMNS EXAMPLE
// ============================================================================

/**
 * Example: Complete Ant Design Table columns definition using Value Mapper
 * 
 * @example
 * import { renderWarehouseLocation, renderHolderLocation, renderStatus } from "@/utils/table-renderers";
 * 
 * const columns: ColumnsType<SupportTool> = [
 *   {
 *     title: "STT",
 *     dataIndex: "id",
 *     render: (_, __, index) => index + 1,
 *     width: 60,
 *   },
 *   {
 *     title: "Số Serial",
 *     dataIndex: "serialNumber",
 *     width: 120,
 *   },
 *   {
 *     title: "Kho lưu trữ",
 *     dataIndex: "storageLocation",
 *     render: renderWarehouseLocation, // ✅ Uses mapper
 *     width: 150,
 *   },
 *   {
 *     title: "Người giữ / Vị trí",
 *     render: (_, record) => renderHolderLocation(record), // ✅ Uses intelligent mapper
 *     width: 200,
 *   },
 *   {
 *     title: "Trạng thái",
 *     dataIndex: "status",
 *     render: renderStatus, // ✅ Uses mapper
 *     width: 120,
 *   },
 * ];
 */
export const exampleSupportToolColumns: ColumnsType<SupportTool> = [
  {
    title: "STT",
    key: "index",
    render: (_, __, index) => index + 1,
    width: 60,
    align: "center",
  },
  {
    title: "Số Serial",
    dataIndex: "serialNumber",
    key: "serialNumber",
    width: 120,
  },
  {
    title: "Kho lưu trữ",
    dataIndex: "storageLocation",
    key: "storageLocation",
    render: renderWarehouseLocation,
    width: 150,
  },
  {
    title: "Người giữ / Vị trí",
    key: "holder",
    render: (_, record) => renderHolderLocation(record),
    width: 200,
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    key: "status",
    render: renderStatus,
    width: 120,
  },
];

// ============================================================================
// EQUIPMENT TABLE COLUMNS (New Backend DTO with LocationInfo)
// ============================================================================

/**
 * Status configuration based on location type
 */
export interface StatusConfig {
  color: "success" | "processing" | "warning" | "error" | "default";
  label: string;
}

/**
 * Get status configuration based on location type
 * 
 * @param locationType - Location type from LocationInfo
 * @returns Status configuration for Ant Design Tag
 * 
 * @example
 * getStatusConfig("WAREHOUSE") // Returns { color: "success", label: "Sẵn sàng" }
 * getStatusConfig("OFFICER") // Returns { color: "processing", label: "Đã cấp phát" }
 * getStatusConfig("CHECKPOINT") // Returns { color: "warning", label: "Biên chế tại chốt" }
 */
export const getStatusConfig = (locationType: LocationInfo["type"] | null | undefined): StatusConfig => {
  const statusMap: Record<LocationInfo["type"], StatusConfig> = {
    WAREHOUSE: {
      color: "success",
      label: "Sẵn sàng",
    },
    OFFICER: {
      color: "processing",
      label: "Đã cấp phát",
    },
    CHECKPOINT: {
      color: "warning",
      label: "Biên chế tại chốt",
    },
  };

  if (!locationType || !statusMap[locationType]) {
    return {
      color: "default",
      label: "—",
    };
  }

  return statusMap[locationType];
};

/**
 * Render holder/location column for Equipment Table
 * 
 * Styling rules:
 * - OFFICER: Blue text (link-like) or Bold text to indicate person
 * - CHECKPOINT: Standard text with geekblue/deep orange color
 * - WAREHOUSE: Secondary text (gray) to imply storage
 * 
 * @param locationInfo - LocationInfo from backend DTO
 * @returns React node with appropriate styling
 */
export const renderHolderLocationColumn = (
  locationInfo: LocationInfo | null | undefined
): React.ReactNode => {
  if (!locationInfo || !locationInfo.label) {
    return <span className="text-slate-400">—</span>;
  }

  const { type, label } = locationInfo;

  switch (type) {
    case "OFFICER":
      // Blue text (link-like) or Bold text to indicate person
      return (
        <span className="font-semibold text-blue-600 hover:text-blue-700">
          {label}
        </span>
      );

    case "CHECKPOINT":
      // Standard text with geekblue/deep orange color
      // Using deep orange (#fa8c16) for better visibility and distinction
      return (
        <span className="text-[#fa8c16] font-medium">
          {label}
        </span>
      );

    case "WAREHOUSE":
      // Secondary text (gray) to imply storage
      return (
        <span className="text-slate-500">
          {label}
        </span>
      );

    default:
      return <span className="text-slate-400">{label}</span>;
  }
};

/**
 * Render status column for Equipment Table
 * 
 * Uses Ant Design Tag with bordered style and color mapping based on location type.
 * 
 * @param locationInfo - LocationInfo from backend DTO
 * @returns Ant Design Tag component
 */
export const renderLocationStatusColumn = (
  locationInfo: LocationInfo | null | undefined
): React.ReactNode => {
  if (!locationInfo) {
    return <span className="text-slate-400">—</span>;
  }

  const statusConfig = getStatusConfig(locationInfo.type);

  return (
    <Tag color={statusConfig.color} bordered>
      {statusConfig.label}
    </Tag>
  );
};

/**
 * Equipment Table Columns Definition
 * 
 * Based on new Backend DTO with currentLocationInfo field.
 * Clean, text-based, enterprise-grade design (NO ICONS).
 * 
 * @example
 * import { equipmentTableColumns } from "@/utils/table-renderers";
 * 
 * <Table
 *   columns={equipmentTableColumns}
 *   dataSource={tools}
 *   rowKey="id"
 * />
 */
export const equipmentTableColumns: ColumnsType<SupportToolWithLocation> = [
  {
    title: "STT",
    key: "index",
    render: (_, __, index) => index + 1,
    width: 60,
    align: "center",
  },
  {
    title: "Số Serial",
    dataIndex: "serialNumber",
    key: "serialNumber",
    width: 120,
  },
  {
    title: "Tên thiết bị",
    dataIndex: "name",
    key: "name",
    width: 150,
  },
  {
    title: "Loại",
    dataIndex: "type",
    key: "type",
    width: 120,
    render: (type: SupportTool["type"]) => {
      const typeLabels: Record<SupportTool["type"], string> = {
        GUN: "Súng",
        RADIO: "Bộ đàm",
        CAMERA: "Camera",
        TRUCK_SCALE: "Cân trọng tải",
        ALCOHOL_METER: "Máy đo nồng độ cồn",
        SPEED_GUN: "Máy bắn tốc độ",
      };
      return <span>{typeLabels[type] || type}</span>;
    },
  },
  {
    title: "Người giữ / Vị trí",
    key: "holderLocation",
    width: 200,
    render: (_, record) => {
      // Use currentLocationInfo from new backend DTO
      return renderHolderLocationColumn(record.currentLocationInfo);
    },
  },
  {
    title: "Trạng thái",
    key: "status",
    width: 150,
    render: (_, record) => {
      // Use currentLocationInfo to determine status
      return renderLocationStatusColumn(record.currentLocationInfo);
    },
  },
];

// ============================================================================
// REVOKE ACTION HANDLER
// ============================================================================

/**
 * Handle revoke action for equipment table
 * 
 * Updates only the modified row in the table state without reloading the entire table.
 * 
 * @param toolId - ID of the tool to revoke
 * @param currentTools - Current array of tools in the table
 * @param setTools - State setter function to update tools array
 * @param revokeApiCall - Optional API function to call (default: supportToolService.revokeTool)
 * 
 * @example
 * const [tools, setTools] = useState<SupportToolWithLocation[]>([]);
 * 
 * const handleRevoke = (toolId: string) => {
 *   createRevokeHandler(toolId, tools, setTools)();
 * };
 */
export const createRevokeHandler = (
  toolId: string,
  currentTools: SupportToolWithLocation[],
  setTools: React.Dispatch<React.SetStateAction<SupportToolWithLocation[]>>,
  revokeApiCall?: (id: string) => Promise<SupportTool>
) => {
  return async () => {
    try {
      // Import service dynamically to avoid circular dependency
      const { supportToolService } = await import("@/services/supportToolService");
      const apiCall = revokeApiCall || supportToolService.revokeTool;
      
      // Call API to revoke tool
      const updatedTool = await apiCall(toolId);
      
      // Update only the modified row in the table state (no full reload)
      setTools((prevTools) =>
        prevTools.map((tool) =>
          tool.id === toolId
            ? { 
                ...tool, 
                ...updatedTool, 
                currentLocationInfo: (updatedTool as SupportToolWithLocation).currentLocationInfo || {
                  type: "WAREHOUSE",
                  label: updatedTool.storageLocation || "Kho lưu trữ",
                  id: updatedTool.id,
                }
              }
            : tool
        )
      );
      
      message.success("Đã thu hồi về kho");
    } catch (error) {
      logger.error("TableRenderers", "Failed to revoke tool", error);
      message.error("Không thể thu hồi thiết bị. Vui lòng thử lại.");
    }
  };
};

/**
 * Render revoke action button for Equipment Table
 * 
 * Only renders if the tool is NOT in warehouse (currentLocationInfo.type !== 'WAREHOUSE')
 * 
 * @param record - Support tool record with currentLocationInfo
 * @param onRevoke - Handler function to call when revoke is confirmed
 * @returns React node with Popconfirm and Button, or null
 */
export const renderRevokeAction = (
  record: SupportToolWithLocation,
  onRevoke: (toolId: string) => void
): React.ReactNode => {
  // Only show revoke button if tool is NOT in warehouse
  if (record.currentLocationInfo?.type === "WAREHOUSE") {
    return null;
  }

  return (
    <Popconfirm
      title="Thu hồi thiết bị?"
      description="Thiết bị sẽ được trả về kho và trạng thái thành Sẵn sàng."
      onConfirm={() => onRevoke(record.id)}
      okText="Thu hồi"
      cancelText="Hủy"
      okButtonProps={{ danger: true }}
    >
      <Tooltip title="Thu hồi về kho">
        <Button
          type="text"
          icon={<UndoOutlined />}
          size="small"
          className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
        />
      </Tooltip>
    </Popconfirm>
  );
};

/**
 * Equipment Table Columns with Actions
 * 
 * Extended version of equipmentTableColumns with "Thao tác" (Actions) column.
 * 
 * @param onRevoke - Handler function for revoke action
 * @returns Complete columns array including actions column
 * 
 * @example
 * const [tools, setTools] = useState<SupportToolWithLocation[]>([]);
 * 
 * const handleRevoke = (toolId: string) => {
 *   createRevokeHandler(toolId, tools, setTools)();
 * };
 * 
 * const columns = getEquipmentTableColumnsWithActions(handleRevoke);
 * 
 * <Table
 *   columns={columns}
 *   dataSource={tools}
 *   rowKey="id"
 * />
 */
export const getEquipmentTableColumnsWithActions = (
  onRevoke: (toolId: string) => void
): ColumnsType<SupportToolWithLocation> => {
  return [
    ...equipmentTableColumns,
    {
      title: "Thao tác",
      key: "actions",
      width: 100,
      align: "center",
      render: (_, record) => {
        return (
          <div className="flex items-center justify-center gap-2">
            {renderRevokeAction(record, onRevoke)}
          </div>
        );
      },
    },
  ];
};

