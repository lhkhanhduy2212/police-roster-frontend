import {
  assignmentsControllerBulkAssign,
  assignmentsControllerGetAssignments,
  configControllerGetPostTools,
  configControllerGetShifts,
  configControllerSavePostToolsConfig,
  rosterControllerGetRoster,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { BulkAssignmentDto, FlatAssignmentDto } from "@/lib/api-gen/types.gen";
import { httpClient } from "./httpClient";
import type {
  AvailabilityResponse,
  PatrolAssignment,
  SupportTool,
  ShiftConfig,
  GetRosterResponse,
  RosterAssignment,
} from "@/types";
import { logger } from "@/utils/logger";
import { unwrapResponse } from "./_shared/unwrapResponse";

interface SmartResolvedToolDto {
  id: string;
  code?: string;
  name?: string;
  serialNumber?: string;
  md?: string | null;
  type: string;
  storageLocation?: string;
  storageDetail?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
  activeShiftIds?: (number | string)[];
}

interface PostToolsResponse {
  tools: SmartResolvedToolDto[];
  count?: number;
}const getAvailability = async (date: string) => {
  const response = await httpClient.get<AvailabilityResponse | { data: AvailabilityResponse; statusCode: number; message: string }>(
    "/api/roster/availability",
    { params: { date } },
  );
  return unwrapResponse(response.data);
};

// Legacy getAssignments - kept for backward compatibility
const getAssignments = async (date?: string) => {
  if (!date) {
    return [];
  }
  const { data } = await assignmentsControllerGetAssignments({
    query: { date },
    throwOnError: true,
  });
  const unwrapped = unwrapApiData(data);
  // Ensure it's always an array
  return Array.isArray(unwrapped) ? unwrapped : [];
};

// New getRoster API - uses /api/roster endpoint with required shiftId
const getRoster = async (date: string, shiftId: number, teamId?: string) => {
  const { data } = await rosterControllerGetRoster({
    query: {
      date,
      shiftId,
      ...(teamId ? { teamId } : {}),
    },
    throwOnError: true,
  });
  const unwrapped = unwrapApiData(data);
  
  // Handle both wrapped and unwrapped responses
  if (unwrapped && typeof unwrapped === "object" && "assignments" in unwrapped) {
    return unwrapped as GetRosterResponse;
  }
  
  // Fallback: if response is just assignments array, wrap it
  if (Array.isArray(unwrapped)) {
    return {
      date,
      shiftId,
      teamId: null,
      assignments: unwrapped as RosterAssignment[],
      totalCount: (unwrapped as unknown[]).length,
    };
  }
  
  // Return empty response structure if invalid
  return {
    date,
    shiftId,
    teamId: null,
    assignments: [],
    totalCount: 0,
  };
};

const getPostTools = async (postId: number | string, shiftConfigId?: number) => {
  // Convert to string for API call (supports both numeric ID and UUID)
  const postIdStr = String(postId);
  const { data: response } = await configControllerGetPostTools({
    path: { postId: postIdStr },
    query: shiftConfigId ? { shiftId: shiftConfigId } : undefined,
    throwOnError: true,
  });
  
  logger.debug("rosterService", "getPostTools - Raw response", {
    responseType: typeof response,
    isArray: Array.isArray(response),
    hasDataProperty: response && typeof response === "object" && "data" in response,
  });

  const unwrapped = unwrapApiData(response);
  
  logger.debug("rosterService", "getPostTools - Unwrapped data", {
    unwrappedType: typeof unwrapped,
    isArray: Array.isArray(unwrapped),
    hasToolsProperty: unwrapped && typeof unwrapped === 'object' && 'tools' in unwrapped,
    toolsCount: unwrapped && typeof unwrapped === 'object' && 'tools' in unwrapped 
      ? (unwrapped as PostToolsResponse).tools?.length || 0 
      : 0,
  });
  
  // Backend returns: {tools: SmartResolvedToolDto[], count: number}
  // Extract tools array from response object
  let toolsArray: SmartResolvedToolDto[] = [];
  
  if (Array.isArray(unwrapped)) {
    // Legacy format: direct array (should not happen with new endpoint)
    toolsArray = unwrapped;
  } else if (unwrapped && typeof unwrapped === 'object' && 'tools' in unwrapped) {
    // New format: {tools: [], count: number}
    const unwrappedObj = unwrapped as PostToolsResponse;
    toolsArray = Array.isArray(unwrappedObj.tools) ? unwrappedObj.tools : [];
  }
  
  // Map SmartResolvedToolDto to SupportTool format
  // Backend now returns: {id, code, name, serialNumber, md, type, source, ownerName, storageDetail, storageLocation, activeShiftIds?}
  // When no shiftId in query, backend returns all tools with activeShiftIds to indicate which shifts the tool is assigned to
  const result = toolsArray.map((tool: SmartResolvedToolDto) => {
    return {
      id: tool.id,
      name: tool.name || tool.code || '',
      serialNumber: tool.serialNumber || '',
      md: tool.md || null,
      type: tool.type as SupportTool['type'],
      status: 'READY' as const,
      storageLocation: tool.storageLocation || '',
      storageDetail: tool.storageDetail || null,
      description: tool.description || null,
      createdAt: tool.createdAt || new Date().toISOString(),
      updatedAt: tool.updatedAt || new Date().toISOString(),
      // Include shift information from backend: activeShiftIds indicates which shifts this tool is assigned to
      // Ensure activeShiftIds is always a number array (backend might return string array)
      activeShiftIds: Array.isArray(tool.activeShiftIds) 
        ? tool.activeShiftIds.map(id => typeof id === 'string' ? parseInt(id, 10) : id).filter(id => !isNaN(id))
        : undefined,
    };
  }) as (SupportTool & { activeShiftIds?: number[] })[];
  
  return result;
};

type SaveAssignmentPayload = {
  date: string;
  shiftConfigId: number | string;
  masterPostId: number | string;
  vehicleId: number | string;
  leaderId?: number | string;
  officerIds: (number | string)[];
  toolIds: (number | string)[];
};

const saveAssignment = async (payload: SaveAssignmentPayload) => {
  const response = await httpClient.post<PatrolAssignment | { data: PatrolAssignment; statusCode: number; message: string }>(
    "/api/assignments",
    payload,
  );
  return unwrapResponse(response.data);
};

const updateAssignment = async (id: number | string, payload: SaveAssignmentPayload) => {
  const response = await httpClient.put<PatrolAssignment | { data: PatrolAssignment; statusCode: number; message: string }>(
    `/api/assignments/${id}`,
    payload,
  );
  return unwrapResponse(response.data);
};

const getShiftConfigs = async (postId?: number | string) => {
  try {
    const baseUrl = "/api/config/shifts";
    
    // Use postId as query parameter if provided (recommended approach)
    // This ensures backend returns only relevant shifts for the specific post
    const params = postId ? { postId: String(postId) } : undefined;
    
    logger.info("rosterService", "GET_SHIFT_CONFIGS", {
      postId,
      baseUrl,
      params,
      note: postId 
        ? "Using postId parameter - backend will return shifts filtered for this post"
        : "No postId provided - backend will return all shifts",
    });
    
    const { data } = await configControllerGetShifts({
      query: postId ? { postId: String(postId) } : undefined,
      throwOnError: true,
    });

    const unwrapped = unwrapApiData(data);
    
    // Ensure it's always an array
    if (!Array.isArray(unwrapped)) {
      logger.warn("rosterService", "GET_SHIFT_CONFIGS_INVALID_FORMAT", {
        message: "Expected array but got non-array response",
        data: unwrapped,
      });
      return [];
    }
    
    // Log shifts received from backend
    logger.info("rosterService", "GET_SHIFT_CONFIGS_RESPONSE", {
      postId,
      totalCount: unwrapped.length,
      shifts: unwrapped.map(s => ({
        id: s.id,
        name: s.name,
        orderIndex: s.orderIndex,
      })),
      allShiftNames: unwrapped.map(s => s.name),
    });
    
    return unwrapped;
  } catch (error) {
    logger.error("rosterService", "GET_SHIFT_CONFIGS_FAILED", {
      postId,
      error,
      message: error instanceof Error ? error.message : String(error),
    });
    return []; // Return empty array on error
  }
};

const getDailyRoster = async (date: string) => {
  try {
    const response = await httpClient.get<PatrolAssignment[] | { data: PatrolAssignment[]; statusCode: number; message: string }>(
      "/api/roster/daily",
      {
        params: { date },
      },
    );
    const unwrapped = unwrapResponse(response.data);
    // Ensure it's always an array
    if (!Array.isArray(unwrapped)) {
      logger.warn("rosterService", "GET_DAILY_ROSTER_INVALID_FORMAT", {
        date,
        message: "Expected array but got non-array response",
        data: unwrapped,
      });
      return [];
    }
    return unwrapped;
  } catch (error) {
    logger.error("rosterService", "GET_DAILY_ROSTER_FAILED", { date, error });
    return []; // Return empty array on error
  }
};

type SavePostToolsConfigPayload = {
  toolIds: (string | number)[];
  shiftIds: number[]; // Array of shift IDs (e.g., [1, 3] for ODD shifts)
};

type SavePostToolsConfigResponse = {
  success: boolean;
  message: string;
  assignedCount: number;
};

const savePostToolsConfig = async (
  postId: number | string,
  payload: SavePostToolsConfigPayload
): Promise<SavePostToolsConfigResponse> => {
  try {
    // Convert to string for API call (supports both numeric ID and UUID)
    const postIdStr = String(postId);
    
    // Ensure toolIds are strings (UUIDs)
    const normalizedPayload = {
      ...payload,
      toolIds: payload.toolIds.map(id => String(id)),
    };
    
    const { data } = await configControllerSavePostToolsConfig({
      path: { postId: postIdStr },
      body: normalizedPayload,
      throwOnError: true,
    });

    const result = unwrapApiData(data);
    
    // Validate response structure
    if (typeof result === 'object' && result !== null && 'success' in result) {
      return result as SavePostToolsConfigResponse;
    }
    
    // Fallback for unexpected response format
    logger.warn("rosterService", "SAVE_POST_TOOLS_CONFIG_UNEXPECTED_RESPONSE", {
      postId,
      response: result,
    });
    
    return {
      success: true,
      message: 'Tool configuration saved successfully',
      assignedCount: normalizedPayload.toolIds.length,
    };
  } catch (error) {
    logger.error("rosterService", "SAVE_POST_TOOLS_CONFIG_FAILED", { postId, payload, error });
    throw error;
  }
};

// Bulk assignment types
type BulkAssignmentItem = {
  targetId: string;        // masterPostId (UUID or numeric string)
  shiftId: string;         // shiftConfigId
  leaderId?: string;       // For PATROL_ROUTE
  memberIds: string[];     // Officer IDs
  vehicleId?: string;
  stationedCheckpointId?: string; // For PATROL_ROUTE stationed at checkpoint
};

type BulkAssignPayload = {
  squadId: string;
  date: string;            // YYYY-MM-DD
  assignments: BulkAssignmentItem[];
};

type BulkAssignResponse = {
  success: boolean;
  message: string;
  createdCount: number;
  errors?: Array<{ targetId: string; shiftId: string; error: string }>;
};

const bulkAssign = async (payload: BulkAssignPayload): Promise<BulkAssignResponse> => {
  try {
    logger.info("rosterService", "BULK_ASSIGN_REQUEST", {
      squadId: payload.squadId,
      date: payload.date,
      assignmentCount: payload.assignments.length,
    });

    const body: BulkAssignmentDto = {
      squadId: payload.squadId,
      date: payload.date,
      assignments: payload.assignments.map<FlatAssignmentDto>((assignment) => ({
        targetId: assignment.targetId,
        shiftId: Number(assignment.shiftId),
        officerIds: assignment.memberIds,
        ...(assignment.leaderId ? { leaderId: assignment.leaderId } : {}),
        ...(assignment.vehicleId ? { vehicleId: assignment.vehicleId } : {}),
      })),
    };

    const { data } = await assignmentsControllerBulkAssign({
      body,
      throwOnError: true,
    });

    const result = unwrapApiData(data) as BulkAssignResponse;

    logger.info("rosterService", "BULK_ASSIGN_SUCCESS", {
      createdCount: result.createdCount,
      hasErrors: !!result.errors?.length,
    });

    return result;
  } catch (error) {
    logger.error("rosterService", "BULK_ASSIGN_FAILED", { payload, error });
    throw error;
  }
};

export const rosterService = {
  getAvailability,
  getAssignments, // Legacy - kept for backward compatibility
  getRoster, // New API endpoint
  getPostTools,
  saveAssignment,
  updateAssignment,
  getShiftConfigs,
  getDailyRoster,
  savePostToolsConfig,
  bulkAssign,
};

