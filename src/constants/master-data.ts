/**
 * Master Data Constants
 * 
 * Centralized mappings for dropdowns, tables, and UI components.
 * Used with Ant Design Select, Table renderers, and Badge components.
 */

import type { OfficerPosition } from "@/types/officer";
import type { VehicleType, VehicleStatus } from "@/types/assignment";
import type { SupportToolType } from "@/types/tool";

// ============================================================================
// STORAGE LOCATIONS
// ============================================================================

/**
 * Storage location options for support tools
 * These values must match the backend Excel template dropdown options
 * 
 * Note: Only warehouses that actually exist in the system should be listed here.
 * Current active warehouses: "Kho Vũ Khí", "Kho Thiết Bị"
 */
export const STORAGE_LOCATIONS: string[] = [
  "Kho Vũ Khí",
  "Kho Thiết Bị",
];

/**
 * Get storage location select options for Ant Design Select
 */
export const getStorageLocationSelectOptions = () => {
  return STORAGE_LOCATIONS.map((location) => ({
    value: location,
    label: location,
  }));
};

// ============================================================================
// OFFICER POSITIONS
// ============================================================================

export interface OfficerPositionOption {
  value: OfficerPosition;
  label: string;
  color: "blue" | "cyan" | "green" | "default";
}

export const OFFICER_POSITIONS: OfficerPositionOption[] = [
  {
    value: "CAPTAIN",
    label: "Đội trưởng",
    color: "blue",
  },
  {
    value: "VICE_CAPTAIN",
    label: "Đội phó",
    color: "cyan",
  },
  {
    value: "TEAM_LEADER",
    label: "Tổ trưởng",
    color: "green",
  },
  {
    value: "MEMBER",
    label: "Cán bộ chiến sĩ",
    color: "default",
  },
];

/**
 * Get officer position label by value
 */
export const getOfficerPositionLabel = (position: OfficerPosition): string => {
  return OFFICER_POSITIONS.find((p) => p.value === position)?.label || position;
};

/**
 * Get officer position color by value
 */
export const getOfficerPositionColor = (
  position: OfficerPosition
): "blue" | "cyan" | "green" | "default" => {
  return (
    OFFICER_POSITIONS.find((p) => p.value === position)?.color || "default"
  );
};

// ============================================================================
// VEHICLE TYPES
// ============================================================================

export interface VehicleTypeOption {
  value: VehicleType;
  label: string;
}

export const VEHICLE_TYPES: VehicleTypeOption[] = [
  {
    value: "CAR",
    label: "Ô tô",
  },
  {
    value: "MOTORBIKE",
    label: "Mô tô",
  },
  {
    value: "TRUCK",
    label: "Xe tải",
  },
  {
    value: "SPECIAL",
    label: "Xe chuyên dụng",
  },
];

/**
 * Get vehicle type label by value
 */
export const getVehicleTypeLabel = (type: VehicleType): string => {
  return VEHICLE_TYPES.find((t) => t.value === type)?.label || type;
};

// ============================================================================
// VEHICLE STATUS & ASSET STATUS
// ============================================================================

export type StatusValue = VehicleStatus | "IN_USE" | "ISSUED";

export interface StatusOption {
  value: StatusValue;
  label: string;
  color: "success" | "warning" | "error" | "processing";
}

export const VEHICLE_STATUS: StatusOption[] = [
  {
    value: "READY",
    label: "Sẵn sàng",
    color: "success",
  },
  {
    value: "MAINTENANCE",
    label: "Bảo dưỡng",
    color: "warning",
  },
  {
    value: "BROKEN",
    label: "Hỏng",
    color: "error",
  },
  {
    value: "IN_USE",
    label: "Đang sử dụng",
    color: "processing",
  },
];

// ============================================================================
// TOOL TYPES (Support Tools / Assets)
// ============================================================================

export interface ToolTypeOption {
  value: SupportToolType;
  label: string;
}

export const TOOL_TYPES: ToolTypeOption[] = [
  {
    value: "GUN",
    label: "Súng",
  },
  {
    value: "ALCOHOL_METER",
    label: "Máy đo nồng độ cồn",
  },
  {
    value: "TRUCK_SCALE",
    label: "Cân trọng tải",
  },
  {
    value: "SPEED_GUN",
    label: "Máy bắn tốc độ",
  },
  {
    value: "RADIO",
    label: "Bộ đàm",
  },
  {
    value: "CAMERA",
    label: "Camera nghiệp vụ",
  },
];

/**
 * Get tool type label by value
 */
export const getToolTypeLabel = (type: SupportToolType): string => {
  return TOOL_TYPES.find((t) => t.value === type)?.label || type;
};

// ============================================================================
// ASSET STATUS (Support Tools Status)
// ============================================================================

/**
 * Asset status mapping for Support Tools
 * Includes all SupportToolStatus values: READY, BROKEN, ISSUED, IN_USE, MAINTENANCE
 */
export const ASSET_STATUS: StatusOption[] = [
  {
    value: "READY",
    label: "Sẵn sàng",
    color: "success",
  },
  {
    value: "BROKEN",
    label: "Hỏng",
    color: "error",
  },
  {
    value: "ISSUED",
    label: "Đã cấp phát",
    color: "processing",
  },
  {
    value: "IN_USE",
    label: "Đang sử dụng",
    color: "processing",
  },
  {
    value: "MAINTENANCE",
    label: "Bảo trì",
    color: "warning",
  },
];

/**
 * Get status label by value
 */
export const getStatusLabel = (status: StatusValue): string => {
  return (
    VEHICLE_STATUS.find((s) => s.value === status)?.label || String(status)
  );
};

/**
 * Get status color by value
 */
export const getStatusColor = (
  status: StatusValue
): "success" | "warning" | "error" | "processing" | "default" => {
  return VEHICLE_STATUS.find((s) => s.value === status)?.color || "default";
};

// ============================================================================
// HELPER FUNCTIONS FOR ANT DESIGN COMPONENTS
// ============================================================================

/**
 * Convert officer positions to Ant Design Select options
 */
export const getOfficerPositionSelectOptions = () => {
  return OFFICER_POSITIONS.map(({ value, label }) => ({
    value,
    label,
  }));
};

/**
 * Convert vehicle types to Ant Design Select options
 */
export const getVehicleTypeSelectOptions = () => {
  return VEHICLE_TYPES.map(({ value, label }) => ({
    value,
    label,
  }));
};

/**
 * Convert status to Ant Design Select options
 */
export const getStatusSelectOptions = () => {
  return VEHICLE_STATUS.map(({ value, label }) => ({
    value,
    label,
  }));
};

/**
 * Convert tool types to Ant Design Select options
 */
export const getToolTypeSelectOptions = () => {
  return TOOL_TYPES.map(({ value, label }) => ({
    value,
    label,
  }));
};

/**
 * Convert asset status to Ant Design Select options
 */
export const getAssetStatusSelectOptions = () => {
  return ASSET_STATUS.map(({ value, label }) => ({
    value,
    label,
  }));
};

/**
 * Render function for Ant Design Table columns (Officer Position)
 */
export const renderOfficerPosition = (position: OfficerPosition) => {
  const config = OFFICER_POSITIONS.find((p) => p.value === position);
  if (!config) return position;

  // For Ant Design Tag component
  return {
    text: config.label,
    color: config.color,
  };
};

/**
 * Render function for Ant Design Table columns (Vehicle Type)
 */
export const renderVehicleType = (type: VehicleType) => {
  return getVehicleTypeLabel(type);
};

/**
 * Render function for Ant Design Table columns (Status)
 */
export const renderStatus = (status: StatusValue) => {
  const config = VEHICLE_STATUS.find((s) => s.value === status);
  if (!config) return String(status);

  // For Ant Design Tag component
  return {
    text: config.label,
    color: config.color,
  };
};

