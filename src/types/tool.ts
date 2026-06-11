export type SupportToolType =
  | "GUN"
  | "RADIO"
  | "CAMERA"
  | "TRUCK_SCALE"
  | "ALCOHOL_METER"
  | "SPEED_GUN";

export type SupportToolStatus = 
  | "READY" 
  | "BROKEN" 
  | "ISSUED" 
  | "IN_USE" 
  | "MAINTENANCE";

export interface SupportTool {
  id: string;
  name: string; // Display name (e.g., "K59")
  serialNumber: string; // e.g., "G-001"
  md?: string | null; // Mật danh (Code Name/Alias, e.g., "TT3", "B4")
  type: SupportToolType;
  status: SupportToolStatus;
  storageLocation: string; // e.g., "KHO_VU_KHI"
  storageDetail?: string | null; // Additional storage info (e.g., "Ngăn 01")
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportToolDto {
  name: string;
  serialNumber: string;
  md?: string | null; // Mật danh (Code Name/Alias, e.g., "TT3", "B4")
  type: SupportToolType;
  status?: SupportToolStatus;
  storageLocation: string;
  storageDetail?: string | null;
  description?: string | null;
}

export interface UpdateSupportToolDto {
  name?: string;
  serialNumber?: string;
  md?: string | null; // Mật danh (Code Name/Alias, e.g., "TT3", "B4")
  type?: SupportToolType;
  status?: SupportToolStatus;
  storageLocation?: string;
  storageDetail?: string | null;
  description?: string | null;
}

export interface QuerySupportToolDto {
  type?: SupportToolType;
  status?: SupportToolStatus;
  q?: string; // Search by serial number or name
}

export interface ImportSupportToolsResponse {
  successCount: number;
  updatedCount?: number;
  createdCount?: number;
  failedCount: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
}

/**
 * Smart Tool Resolver Response Types
 * Used for /api/config/post-tools/:postId endpoint
 */
export interface SmartResolvedTool {
  id: string;
  code: string; // md, serialNumber, or name
  name: string;
  type: SupportToolType;
  source: "PERSONAL" | "POST";
  ownerName: string; // Officer name or Post name
}

export interface ResolveToolsForShiftResponse {
  tools: SmartResolvedTool[];
  count: number;
}


