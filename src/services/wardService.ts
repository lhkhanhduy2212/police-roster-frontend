import {
  wardsControllerCreate,
  wardsControllerFindAll,
  wardsControllerRemove,
  wardsControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { CreateWardDto, UpdateWardDto } from "@/lib/api-gen/types.gen";
import type { Ward } from "@/types";
import { logger } from "@/utils/logger";
import { httpClient } from "./httpClient";
import { unwrapResponse } from "./_shared/unwrapResponse";

type WardResponse = Ward & {
  teamId?: string | null;
  bchId?: string | null;
  teamName?: string | null;
  bchName?: string | null;
  managingTeam?: { id?: string | null; name?: string | null; fullName?: string | null };
  // Backend returns managingBch (lowercase 'bch') - this is the correct field name
  managingBch?: { id?: string | null; name?: string | null; fullName?: string | null };
  // Legacy/alternative format (uppercase)
  managingBCH?: { id?: string | null; name?: string | null; fullName?: string | null };
  // Backend may return managingBchId (lowercase) or managingBCHId (uppercase)
  managingBchId?: string | null;
  managingBCHId?: string | null;
  // Các field có thể có từ backend
  managingTeamName?: string | null;
  managingBCHName?: string | null;
};

/**
 * Convert value to number, or generate a unique numeric ID from UUID string
 */
const toNumber = (value?: number | string | null, fallbackIndex?: number): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    // Try to parse as number first
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
    // If it's a UUID or non-numeric string, generate a unique numeric hash
    // Simple hash function to convert string to number
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      const char = value.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    // Ensure positive number
    return Math.abs(hash) || (fallbackIndex !== undefined ? fallbackIndex + 1000000 : null);
  }
  return fallbackIndex !== undefined ? fallbackIndex + 1000000 : null;
};

const toStringId = (value?: string | number | null): string | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return null;
};

const normalizeWard = (dto: WardResponse, index: number): Ward => {
  const rawDisplayOrder =
    (dto.displayOrder as number | string | null | undefined) ?? null;
  const rawManagingTeamId =
    dto.managingTeamId ??
    dto.teamId ??
    dto.managingTeam?.id ??
    null;

  // Handle both managingBchId (lowercase, from schema) and managingBCHId (uppercase, legacy)
  const rawManagingBCHId =
    dto.managingBchId ??  // Backend schema uses lowercase 'bch'
    dto.managingBCHId ??  // Legacy/alternative format
    dto.bchId ??
    dto.managingBch?.id ??  // Backend returns managingBch (lowercase)
    dto.managingBCH?.id ??  // Legacy format
    null;

  // Preserve original UUID for API calls
  const originalId = dto.id as string | number | null | undefined;
  const isUuidLike = typeof originalId === 'string' && (
    originalId.length === 36 || // Standard UUID with dashes
    originalId.length === 32 || // UUID without dashes
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(originalId) // UUID pattern
  );
  const uuidString = isUuidLike ? originalId : null;

  return {
    id: toNumber(dto.id, index) ?? index + 1000000,
    uuid: uuidString ?? undefined, // Store UUID for API calls
    name: dto.name ?? "",
    code: (dto as { code?: string | null }).code ?? null,
    description: dto.description ?? undefined,
    displayOrder: toNumber(rawDisplayOrder) ?? index + 1,
    managingTeamId: toStringId(rawManagingTeamId),
    managingTeamName:
      dto.managingTeamName ??
      dto.teamName ??
      dto.managingTeam?.name ??
      dto.managingTeam?.fullName ??
      null,
    managingBCHId: toStringId(rawManagingBCHId),
    managingBCHName:
      dto.managingBCHName ??
      dto.bchName ??
      dto.managingBch?.fullName ??  // ✅ Backend returns managingBch.fullName (lowercase)
      dto.managingBch?.name ??      // Fallback to name if fullName not available
      dto.managingBCH?.fullName ??   // Legacy format (uppercase)
      dto.managingBCH?.name ??       // Legacy format fallback
      null,
  };
};

// Matches backend DTOs: CreateWardDto / UpdateWardDto
type WardPayload = {
  name: string;
  description?: string | null; // Allow null to explicitly clear the field
  managingTeamId?: string;
  // Backend DTO uses 'managingBchId' (lowercase 'bch'), not 'managingBCHId'
  managingBchId?: string;
};

const toCreateWardDto = (payload: WardPayload): CreateWardDto => ({
  name: payload.name,
  ...(payload.description ? { description: payload.description } : {}),
  ...(payload.managingTeamId ? { managingTeamId: payload.managingTeamId } : {}),
  ...(payload.managingBchId ? { managingBchId: payload.managingBchId } : {}),
});

const toUpdateWardDto = (payload: WardPayload): UpdateWardDto => ({
  ...(payload.name !== undefined ? { name: payload.name } : {}),
  ...(payload.description ? { description: payload.description } : {}),
  ...(payload.managingTeamId ? { managingTeamId: payload.managingTeamId } : {}),
  ...(payload.managingBchId ? { managingBchId: payload.managingBchId } : {}),
});

const getWards = async (): Promise<Ward[]> => {
  try {
    // Backend endpoint: GET /api/wards (full CRUD controller)
    logger.info("WardService", "Fetching wards :: /api/wards");
    const { data } = await wardsControllerFindAll({ throwOnError: true });
    const unwrapped = unwrapApiData(data);
    const wardsData: WardResponse[] = Array.isArray(unwrapped) ? unwrapped : [];
    
    // Log response structure for debugging
    if (Array.isArray(wardsData)) {
      logger.info("WardService", "Received wards ::", { count: wardsData.length });
      // Log first ward structure to verify backend response format
      if (wardsData.length > 0) {
        const firstWard = wardsData[0];
        logger.info("WardService", "Sample ward structure ::", {
          id: firstWard.id,
          name: firstWard.name,
          hasManagingBch: !!firstWard.managingBch,
          managingBchFullName: firstWard.managingBch?.fullName,
          hasManagingBCH: !!firstWard.managingBCH,
          managingBCHFullName: firstWard.managingBCH?.fullName,
          managingBCHName: firstWard.managingBCHName,
        });
      }
    } else {
      logger.warn("WardService", "Unexpected response type ::", { type: typeof wardsData });
    }
    
    if (!Array.isArray(wardsData)) {
      logger.error("WardService", "Invalid response format ::", { type: typeof wardsData });
      return [];
    }
    
    const normalized = wardsData.map((dto, index) => {
      const ward = normalizeWard(dto, index);
      // Chỉ log chi tiết cho 5 wards đầu tiên
      if (index < 5) {
        logger.info("WardService", "Normalized ward ::", {
          id: ward.id,
          name: ward.name,
          managingTeamId: ward.managingTeamId,
          managingTeamName: ward.managingTeamName,
          managingBCHId: ward.managingBCHId,
          managingBCHName: ward.managingBCHName,
        });
      }
      return ward;
    });
    
    logger.info("WardService", "Normalization complete ::", { count: normalized.length });
    return normalized.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (error: unknown) {
    // Log chi tiết lỗi từ backend
    if (error && typeof error === "object" && "response" in error) {
      const axiosError = error as { response?: { data?: unknown; status?: number } };
      const errorData = axiosError.response?.data;
      const status = axiosError.response?.status;
      
      logger.error("WardService", "API error ::", {
        status,
        error: errorData,
      });
      
      // Log message từ backend nếu có
      if (errorData && typeof errorData === "object" && "message" in errorData) {
        logger.error("WardService", "Backend message ::", {
          message: (errorData as { message?: string }).message,
        });
      }
    } else {
      logger.error("WardService", "Fetch wards failure ::", error);
    }
    
    // Trả về mảng rỗng thay vì throw để UI không bị crash
    // Lỗi đã được log đầy đủ ở trên và trong httpClient interceptor
    return [];
  }
};

const createWard = async (payload: WardPayload): Promise<void> => {
  await wardsControllerCreate({
    body: toCreateWardDto(payload),
    throwOnError: true,
  });
};

const updateWard = async (id: string, payload: WardPayload): Promise<void> => {
  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    logger.error("WardService", "INVALID_UUID_FORMAT", {
      id,
      message: "Ward ID must be a valid UUID format. Received invalid format.",
    });
    throw new Error(`Invalid ward ID format. Expected UUID, but received: ${id}`);
  }
  await wardsControllerUpdate({
    path: { id },
    body: toUpdateWardDto(payload),
    throwOnError: true,
  });
};

const deleteWard = async (id: string): Promise<void> => {
  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    logger.error("WardService", "INVALID_UUID_FORMAT", {
      id,
      message: "Ward ID must be a valid UUID format. Received invalid format.",
    });
    throw new Error(`Invalid ward ID format. Expected UUID, but received: ${id}`);
  }
  await wardsControllerRemove({
    path: { id },
    throwOnError: true,
  });
};

const reorderWards = async (ids: number[]): Promise<Ward[]> => {
  const response = await httpClient.put<
    WardResponse[] | { data: WardResponse[]; statusCode: number; message: string }
  >("/api/wards/reorder", ids);
  const unwrapped = unwrapResponse(response.data);
  const wardsData: WardResponse[] = Array.isArray(unwrapped) ? unwrapped : [];

  if (!Array.isArray(wardsData)) {
    logger.warn("WardService", "Unexpected reorder response ::", { type: typeof wardsData });
    return [];
  }

  const normalized = wardsData.map((dto, index) => normalizeWard(dto, index));
  return normalized.sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
  );
};

export const wardService = {
  getWards,
  createWard,
  updateWard,
  deleteWard,
  reorderWards,
};
