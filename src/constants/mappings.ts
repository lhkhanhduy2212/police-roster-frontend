/**
 * Value Mapper Configuration
 * 
 * Centralized mappings for converting backend enum keys to display labels.
 * This ensures UI consistency and handles both enum keys (e.g., "KHO_VU_KHI") 
 * and display labels (e.g., "Kho Vũ Khí") from the database.
 * 
 * @module constants/mappings
 */

// ============================================================================
// WAREHOUSE / STORAGE LOCATION MAPPINGS
// ============================================================================

/**
 * Warehouse enum keys (as they appear in backend/database)
 */
export type WarehouseEnumKey =
  | "KHO_VU_KHI"
  | "KHO_THIET_BI"
  | "KHO_DON_VI"
  | "KHO_09"
  | "KHO_PHUONG_TIEN"
  | "KHO_TAM_GIU";

/**
 * Warehouse display labels (Vietnamese)
 */
export type WarehouseDisplayLabel =
  | "Kho Vũ Khí"
  | "Kho Thiết Bị"
  | "Kho Đơn Vị"
  | "Kho 09"
  | "Kho Phương Tiện"
  | "Kho Tạm Giữ";

/**
 * Warehouse Label Mapping
 * Maps enum keys to display labels for consistent UI rendering
 */
export const WarehouseLabelMap: Record<string, WarehouseDisplayLabel> = {
  // Enum keys (backend format)
  KHO_VU_KHI: "Kho Vũ Khí",
  KHO_THIET_BI: "Kho Thiết Bị",
  KHO_DON_VI: "Kho Đơn Vị",
  KHO_09: "Kho 09",
  KHO_PHUONG_TIEN: "Kho Phương Tiện",
  KHO_TAM_GIU: "Kho Tạm Giữ",
  
  // Display labels (already formatted - for backward compatibility)
  "Kho Vũ Khí": "Kho Vũ Khí",
  "Kho Thiết Bị": "Kho Thiết Bị",
  "Kho Đơn Vị": "Kho Đơn Vị",
  "Kho 09": "Kho 09",
  "Kho Phương Tiện": "Kho Phương Tiện",
  "Kho Tạm Giữ": "Kho Tạm Giữ",
} as const;

/**
 * Reverse mapping: Display label to enum key (if needed for API calls)
 */
export const WarehouseEnumMap: Record<WarehouseDisplayLabel, WarehouseEnumKey> = {
  "Kho Vũ Khí": "KHO_VU_KHI",
  "Kho Thiết Bị": "KHO_THIET_BI",
  "Kho Đơn Vị": "KHO_DON_VI",
  "Kho 09": "KHO_09",
  "Kho Phương Tiện": "KHO_PHUONG_TIEN",
  "Kho Tạm Giữ": "KHO_TAM_GIU",
} as const;

// ============================================================================
// STATUS MAPPINGS
// ============================================================================

import type { SupportToolStatus } from "@/types/tool";

/**
 * Status Label Mapping
 * Maps status enum keys to display labels
 */
export const StatusLabelMap: Record<SupportToolStatus, string> = {
  READY: "Sẵn sàng",
  BROKEN: "Hỏng",
  ISSUED: "Đã cấp phát",
  IN_USE: "Đang sử dụng",
  MAINTENANCE: "Bảo trì",
} as const;

// ============================================================================
// HOLDER TYPE IDENTIFIERS
// ============================================================================

/**
 * Holder type discriminator
 * Used to identify whether a holder is a Warehouse, Officer, or Checkpoint
 */
export type HolderType = "WAREHOUSE" | "OFFICER" | "CHECKPOINT" | "UNKNOWN";

/**
 * Holder information structure
 */
export interface HolderInfo {
  type: HolderType;
  value: string; // Raw value from backend
  displayLabel: string; // Formatted display label
  icon?: string; // Optional icon identifier
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get warehouse display label from enum key or existing label
 * 
 * @param value - Warehouse enum key (e.g., "KHO_VU_KHI") or display label (e.g., "Kho Vũ Khí")
 * @returns Display label or original value if not found in mapping
 * 
 * @example
 * getWarehouseLabel("KHO_VU_KHI") // Returns "Kho Vũ Khí"
 * getWarehouseLabel("Kho Vũ Khí") // Returns "Kho Vũ Khí"
 * getWarehouseLabel("UNKNOWN") // Returns "UNKNOWN"
 */
export const getWarehouseLabel = (value: string): string => {
  if (!value) return "Kho lưu trữ";
  
  // Check if value exists in mapping
  const normalizedValue = value.trim();
  return WarehouseLabelMap[normalizedValue] || normalizedValue;
};

/**
 * Get status display label from enum key
 * 
 * @param status - Status enum key
 * @returns Display label
 */
export const getStatusLabel = (status: SupportToolStatus): string => {
  return StatusLabelMap[status] || status;
};

/**
 * Detect holder type from value
 * 
 * @param value - Holder value from backend
 * @returns HolderType discriminator
 */
export const detectHolderType = (value: string): HolderType => {
  if (!value) return "UNKNOWN";
  
  const normalized = value.trim().toUpperCase();
  
  // Check if it's a warehouse enum key
  if (normalized.startsWith("KHO_") || WarehouseLabelMap[value]) {
    return "WAREHOUSE";
  }
  
  // Check if it looks like a checkpoint/post name (contains "Chốt" or "Tuyến")
  if (normalized.includes("CHOT") || normalized.includes("TUYEN") || normalized.includes("CHỐT") || normalized.includes("TUYẾN")) {
    return "CHECKPOINT";
  }
  
  // Check if it looks like an officer name (contains Vietnamese characters and spaces)
  // Officer names typically don't match enum patterns
  if (/^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+$/i.test(value)) {
    return "OFFICER";
  }
  
  return "UNKNOWN";
};

/**
 * Format holder location with intelligent type detection
 * 
 * This function handles the complex logic of determining whether the holder is:
 * - A Warehouse (enum key or display label)
 * - An Officer (full name)
 * - A Checkpoint/Post (name)
 * 
 * @param record - Support tool record with holder information
 * @param options - Optional configuration
 * @returns Formatted holder information
 * 
 * @example
 * formatHolderLocation({ storageLocation: "KHO_VU_KHI" })
 * // Returns: { type: "WAREHOUSE", value: "KHO_VU_KHI", displayLabel: "Kho Vũ Khí" }
 * 
 * formatHolderLocation({ storageLocation: "Nguyễn Văn A" })
 * // Returns: { type: "OFFICER", value: "Nguyễn Văn A", displayLabel: "Nguyễn Văn A" }
 */
export const formatHolderLocation = (
  record: {
    storageLocation?: string | null;
    holderName?: string | null;
    ownerName?: string | null;
    status?: string;
  },
  options?: {
    fallback?: string;
    includeIcon?: boolean;
  }
): HolderInfo => {
  const { fallback = "Kho lưu trữ", includeIcon = false } = options || {};
  
  // Priority: holderName > ownerName > storageLocation
  const rawValue = record.holderName || record.ownerName || record.storageLocation || fallback;
  
  if (!rawValue || rawValue === fallback) {
    return {
      type: "WAREHOUSE",
      value: fallback,
      displayLabel: fallback,
    };
  }
  
  // Detect holder type
  const type = detectHolderType(rawValue);
  
  // Format display label based on type
  let displayLabel: string;
  
  switch (type) {
    case "WAREHOUSE":
      displayLabel = getWarehouseLabel(rawValue);
      break;
    
    case "OFFICER":
      displayLabel = rawValue; // Officer names are already display-ready
      break;
    
    case "CHECKPOINT":
      displayLabel = rawValue; // Checkpoint names are already display-ready
      break;
    
    default:
      displayLabel = rawValue; // Fallback to original value
  }
  
  return {
    type,
    value: rawValue,
    displayLabel,
    ...(includeIcon && {
      icon: type === "WAREHOUSE" ? "warehouse" : type === "OFFICER" ? "user" : "map-pin",
    }),
  };
};

/**
 * Check if a value is a warehouse enum key
 * 
 * @param value - Value to check
 * @returns True if value is a warehouse enum key
 */
export const isWarehouseEnumKey = (value: string): boolean => {
  return value.startsWith("KHO_") || WarehouseLabelMap[value] !== undefined;
};

/**
 * Get all warehouse display labels (for dropdowns/filters)
 * 
 * @returns Array of display labels
 */
export const getAllWarehouseLabels = (): WarehouseDisplayLabel[] => {
  return Object.values(WarehouseLabelMap).filter(
    (label, index, self) => self.indexOf(label) === index // Remove duplicates
  ) as WarehouseDisplayLabel[];
};

