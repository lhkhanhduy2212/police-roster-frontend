import {
  masterDataControllerCreateMasterPost,
  masterDataControllerDeleteMasterPost,
  masterDataControllerFindAllMasterPosts,
  masterDataControllerReorderMasterPosts,
  masterDataControllerUpdateMasterPost,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type {
  CreateMasterPostDto,
  UpdateMasterPostDto,
} from "@/lib/api-gen/types.gen";
import type { MasterPost } from "@/types";
import { httpClient } from "./httpClient";
import { logger } from "@/utils/logger";

type MasterPostPayload = {
  name: string;
  code?: string | null;
  type: MasterPost["type"];
  description?: string;
  shiftConfig: string | null;
  category?: string | null;
  managingTeamId?: string | null;
  wardId?: string | null;
  managingBchId?: string | null;
};

interface MasterPostDto {
  id?: string | number | null;
  name?: string;
  code?: string | null;
  type?: string;
  category?: 'B_PLUS' | 'B_REGULAR' | null;
  description?: string;
  displayOrder?: number | string | null;
  shiftConfig?: string | null;
  shift_config?: string | null;
  managingTeamId?: string | null;
  teamId?: string | null;
  managingTeam?: { id?: string | null; name?: string | null };
  teamName?: string | null;
  managingTeamName?: string | null;
}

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

/**
 * Determine classification (B+ or B) based on code and name
 * @param code Master post code
 * @param name Master post name
 * @returns 'B_PLUS' if B+, 'B_REGULAR' if B, null otherwise
 */
const getClassification = (code: string | null | undefined, name: string): 'B_PLUS' | 'B_REGULAR' | null => {
  if (!code && !name) return null;
  
  const codeUpper = code?.toUpperCase() || '';
  const nameUpper = name.toUpperCase();
  
  // Check for B+ classification
  if (codeUpper === 'B_PLUS' || codeUpper.includes('B_PLUS') || 
      nameUpper.includes('B+') || nameUpper.includes('B_PLUS')) {
    return 'B_PLUS';
  }
  
  // Check for B classification (code starts with B but not B_PLUS)
  if (codeUpper.startsWith('B') && codeUpper !== 'B_PLUS') {
    // Match patterns like B1, B2, B3, etc.
    if (/^B\d+$/.test(codeUpper)) {
      return 'B_REGULAR';
    }
  }
  
  // Check name for B pattern (e.g., "Chốt B1", "Chốt B2")
  if (nameUpper.match(/\bB\d+\b/) && !nameUpper.includes('B+')) {
    return 'B_REGULAR';
  }
  
  return null;
};

type PostType = 'TRAFFIC' | 'WAREHOUSE' | 'UNIT_DUTY' | 'PATROL_ROUTE';

const toApiPostType = (
  type: MasterPost["type"],
): CreateMasterPostDto["type"] =>
  type === "B_PLUS" || type === "B_REGULAR" ? "TRAFFIC" : type;

const toApiCategory = (
  payload: MasterPostPayload,
): CreateMasterPostDto["category"] | undefined => {
  if (payload.category === "B_PLUS" || payload.category === "B_REGULAR") {
    return payload.category;
  }
  if (payload.type === "B_PLUS" || payload.type === "B_REGULAR") {
    return payload.type;
  }
  return undefined;
};

const toCreateMasterPostDto = (
  payload: MasterPostPayload,
): CreateMasterPostDto => ({
  code: payload.code ?? "",
  name: payload.name,
  type: toApiPostType(payload.type),
  ...(toApiCategory(payload) ? { category: toApiCategory(payload) } : {}),
  ...(payload.description ? { description: payload.description } : {}),
  ...(payload.shiftConfig ? { shiftConfig: payload.shiftConfig } : {}),
  ...(payload.managingTeamId ? { managingTeamId: payload.managingTeamId } : {}),
  ...(payload.wardId ? { wardId: payload.wardId } : {}),
  ...(payload.managingBchId ? { managingBCHId: payload.managingBchId } : {}),
});

const toUpdateMasterPostDto = (
  payload: MasterPostPayload,
): UpdateMasterPostDto => ({
  ...(payload.code ? { code: payload.code } : {}),
  name: payload.name,
  type: toApiPostType(payload.type),
  ...(toApiCategory(payload) ? { category: toApiCategory(payload) } : {}),
  ...(payload.description ? { description: payload.description } : {}),
  ...(payload.shiftConfig ? { shiftConfig: payload.shiftConfig } : {}),
  ...(payload.managingTeamId ? { managingTeamId: payload.managingTeamId } : {}),
  ...(payload.wardId ? { wardId: payload.wardId } : {}),
  ...(payload.managingBchId ? { managingBCHId: payload.managingBchId } : {}),
});

const getMasterPosts = async (type?: PostType | PostType[]): Promise<MasterPost[]> => {
  let response: unknown;
  if (Array.isArray(type)) {
    const typesParam = type.join(",");
    const httpResponse = await httpClient.get("/api/master-data/master-posts", {
      params: { types: typesParam },
    });
    response =
      (httpResponse.data as { data?: unknown })?.data || httpResponse.data;
  } else {
    const { data } = await masterDataControllerFindAllMasterPosts({
      query: type ? { type } : undefined,
      throwOnError: true,
    });
    response = unwrapApiData(data);
  }
  
  // Backend wraps response in { data: {...}, statusCode: 200, message: "Success" }
  // The generated API client might return the full response or just the data
  const responseData = response as { data?: MasterPostDto[] } | MasterPostDto[];
  const data: MasterPostDto[] = Array.isArray(responseData)
    ? responseData
    : (responseData && !Array.isArray(responseData) && Array.isArray(responseData.data))
      ? responseData.data
      : [];

  if (!Array.isArray(data) || data.length === 0) {
    // If no data, return empty array (fallback will be used by useMasterPosts hook)
    return [];
  }

  const normalized = data
    .map((dto: MasterPostDto, index: number) => {
      const rawDisplayOrder = dto.displayOrder;
      const rawManagingTeamId = dto.managingTeamId;
      const rawTeamId = dto.teamId;
      const rawNestedTeamId = dto.managingTeam?.id;

      const rawCode = dto.code;
      const rawName = dto.name ?? "";
      const backendType = dto.type;

      // Store original UUID for API calls
      // Backend always returns UUID as string, so we should preserve it
      const originalId = dto.id as string | number | null | undefined;
      // Only use string IDs as UUID (backend UUIDs are strings, typically 36 chars with dashes)
      // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (36 chars)
      // Also accept shorter UUIDs without dashes (32 chars) or any string that looks like a UUID
      const isUuidLike = typeof originalId === 'string' && (
        originalId.length === 36 || // Standard UUID with dashes
        originalId.length === 32 || // UUID without dashes
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(originalId) // UUID pattern
      );
      const uuidString = isUuidLike ? originalId : null;
      
      // Log warning if UUID is missing (for debugging)
      if (!uuidString) {
        logger.warn("masterPostService", "MISSING_OR_INVALID_UUID", { 
          originalId, 
          type: typeof originalId,
          name: rawName,
        });
      }

      // Preserve category from backend (B_PLUS or B_REGULAR for TRAFFIC posts)
      // This is the source of truth - backend stores the classification
      const backendCategory = dto.category;

      // Determine classification for TRAFFIC posts
      // Priority: 1) backend category, 2) determine from code/name, 3) default to B_REGULAR
      let finalType: MasterPost["type"] = backendType as MasterPost["type"];
      if (backendType === 'TRAFFIC') {
        // If backend provides category, use it to set type
        if (backendCategory === 'B_PLUS') {
          finalType = 'B_PLUS';
        } else if (backendCategory === 'B_REGULAR') {
          finalType = 'B_REGULAR';
        } else {
          // Fallback: determine from code/name if backend category is not available
          const classification = getClassification(rawCode, rawName);
          if (classification === 'B_PLUS') {
            finalType = 'B_PLUS';
          } else if (classification === 'B_REGULAR') {
            finalType = 'B_REGULAR';
          } else {
            // Default to B_REGULAR for TRAFFIC posts without clear classification
            finalType = 'B_REGULAR';
          }
        }
      } else {
        // For non-TRAFFIC posts, use backend type as-is
        finalType = (backendType as MasterPost["type"]) || "B_REGULAR";
      }

      // Extract shiftConfig from backend (check both camelCase and snake_case)
      const rawShiftConfig = dto.shiftConfig ?? dto.shift_config;

      return {
        id: toNumber(dto.id, index) ?? index + 1000000,
        uuid: uuidString ?? undefined, // Store UUID for API calls
        name: rawName,
        code: rawCode ?? null,
        type: finalType,
        category: backendCategory ?? null, // Preserve backend category field
      description: dto.description ?? undefined,
        displayOrder: toNumber(rawDisplayOrder) ?? index + 1,
      shiftConfig: rawShiftConfig ?? null,
        managingTeamId: toStringId(
          rawManagingTeamId ?? rawTeamId ?? rawNestedTeamId,
        ),
        managingTeamName:
          dto.managingTeamName ??
          dto.teamName ??
          dto.managingTeam?.name ??
          null,
      };
    })
    .sort((a: MasterPost, b: MasterPost) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map((post: MasterPost, index: number) => ({
      ...post,
      displayOrder: index + 1,
    }));

  return normalized;
};

const reorderPosts = async (posts: MasterPost[]): Promise<void> => {
  // Backend expects: { masterPosts: Array<{ id: string (UUID), displayOrder: number }> }
  // Filter out posts without valid UUIDs and log warnings
  const validPosts: Array<{ id: string; displayOrder: number }> = [];
  const skippedPosts: MasterPost[] = [];

  for (const post of posts) {
    if (post.uuid && typeof post.uuid === 'string') {
      // Validate UUID format (basic check)
      const isUuidFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(post.uuid) ||
                           post.uuid.length === 32; // UUID without dashes
      
      if (isUuidFormat) {
        // Ensure displayOrder is an integer (backend requires @IsInt())
        const displayOrder = typeof post.displayOrder === 'number' 
          ? Math.floor(post.displayOrder) 
          : 1;
        
        validPosts.push({
          id: post.uuid,
          displayOrder: displayOrder > 0 ? displayOrder : 1, // Ensure positive integer
        });
      } else {
        logger.warn("masterPostService", "INVALID_UUID_FORMAT", {
          name: post.name,
          uuid: post.uuid,
          id: post.id,
        });
        skippedPosts.push(post);
      }
    } else {
      logger.warn("masterPostService", "MISSING_UUID", {
        name: post.name,
        id: post.id,
        uuid: post.uuid,
      });
      skippedPosts.push(post);
    }
  }

  if (validPosts.length === 0) {
    throw new Error('No valid posts with UUIDs found for reordering');
  }

  if (skippedPosts.length > 0) {
    logger.warn("masterPostService", "REORDER_SKIPPED_POSTS", {
      count: skippedPosts.length,
      reason: "posts without valid UUIDs",
    });
  }

  const payload = {
    masterPosts: validPosts,
  };
  
  logger.debug("masterPostService", "REORDER_PAYLOAD", {
    postCount: validPosts.length,
  });
  
  await masterDataControllerReorderMasterPosts({
    body: payload,
    throwOnError: true,
  });
};

const createMasterPost = async (payload: MasterPostPayload): Promise<void> => {
  await masterDataControllerCreateMasterPost({
    body: toCreateMasterPostDto(payload),
    throwOnError: true,
  });
};

const updateMasterPost = async (
  id: number | string,
  payload: MasterPostPayload,
): Promise<void> => {
  const idString = typeof id === "string" ? id : String(id);
  await masterDataControllerUpdateMasterPost({
    path: { id: idString },
    body: toUpdateMasterPostDto(payload),
    throwOnError: true,
  });
};

const deleteMasterPost = async (id: number | string): Promise<void> => {
  const idString = typeof id === "string" ? id : String(id);
  await masterDataControllerDeleteMasterPost({
    path: { id: idString },
    throwOnError: true,
  });
};

export const masterPostService = {
  getMasterPosts,
  reorderPosts,
  createMasterPost,
  updateMasterPost,
  deleteMasterPost,
};
