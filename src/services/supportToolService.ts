import {
  supportToolsControllerAssignEquipmentById,
  supportToolsControllerCreate,
  supportToolsControllerDownloadImportTemplate,
  supportToolsControllerFindAll,
  supportToolsControllerFindOne,
  supportToolsControllerRemove,
  supportToolsControllerRevokeEquipmentByIdPost,
  supportToolsControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type {
  CreateSupportToolDto as ApiCreateSupportToolDto,
  SupportToolResponseDto,
  UpdateSupportToolDto as ApiUpdateSupportToolDto,
} from "@/lib/api-gen/types.gen";
import { logger } from "@/utils/logger";
import { httpClient } from "./httpClient";
import type {
  SupportTool,
  CreateSupportToolDto,
  UpdateSupportToolDto,
  QuerySupportToolDto,
  ImportSupportToolsResponse,
} from "@/types";

const nowIso = () => new Date().toISOString();

const normalizeStatus = (
  status: SupportToolResponseDto["status"],
): SupportTool["status"] => (status === "LIQUIDATED" ? "BROKEN" : status);

const normalizeSupportTool = (tool: SupportToolResponseDto): SupportTool => ({
  id: tool.id,
  name: tool.name,
  serialNumber: tool.serialNumber ?? "",
  md: tool.md ?? null,
  type: tool.type,
  status: normalizeStatus(tool.status),
  storageLocation: tool.storageLocation,
  storageDetail: tool.storageDetail ?? null,
  description: tool.description ?? null,
  createdAt: nowIso(),
  updatedAt: nowIso(),
});

const toApiCreatePayload = (
  payload: CreateSupportToolDto,
): ApiCreateSupportToolDto => ({
  name: payload.name,
  serialNumber: payload.serialNumber,
  ...(payload.md ? { md: payload.md } : {}),
  type: payload.type,
  ...(payload.status ? { status: payload.status } : {}),
  storageLocation: payload.storageLocation as ApiCreateSupportToolDto["storageLocation"],
  ...(payload.storageDetail ? { storageDetail: payload.storageDetail } : {}),
  ...(payload.description ? { description: payload.description } : {}),
});

const toApiUpdatePayload = (
  payload: UpdateSupportToolDto,
): ApiUpdateSupportToolDto => ({
  ...(payload.name !== undefined ? { name: payload.name } : {}),
  ...(payload.serialNumber !== undefined ? { serialNumber: payload.serialNumber } : {}),
  ...(payload.md ? { md: payload.md } : {}),
  ...(payload.type !== undefined ? { type: payload.type } : {}),
  ...(payload.status !== undefined ? { status: payload.status } : {}),
  ...(payload.storageLocation !== undefined
    ? {
        storageLocation:
          payload.storageLocation as ApiUpdateSupportToolDto["storageLocation"],
      }
    : {}),
  ...(payload.storageDetail ? { storageDetail: payload.storageDetail } : {}),
  ...(payload.description ? { description: payload.description } : {}),
});

const getSupportTools = async (
  params?: QuerySupportToolDto,
): Promise<SupportTool[]> => {
  const validParams: QuerySupportToolDto = {};
  if (params?.type) validParams.type = params.type;
  if (params?.status) validParams.status = params.status;
  if (params?.q) validParams.q = params.q;

  const { data } = await supportToolsControllerFindAll({
    query: Object.keys(validParams).length > 0 ? validParams : undefined,
    throwOnError: true,
  });

  if (process.env.NODE_ENV === "development") {
    logger.debug("supportToolService", "getSupportTools - Raw response", {
      isArray: Array.isArray(data),
      hasDataProperty: data && typeof data === "object" && "data" in data,
    });
  }

  const rawTools = unwrapApiData(data);
  const result: SupportTool[] = Array.isArray(rawTools)
    ? (rawTools as SupportToolResponseDto[]).map(normalizeSupportTool)
    : [];

  if (process.env.NODE_ENV === "development") {
    logger.debug("supportToolService", "getSupportTools - Unwrapped tools", {
      count: result.length,
    });
  }

  return result;
};

const getSupportTool = async (id: string): Promise<SupportTool> => {
  const { data } = await supportToolsControllerFindOne({
    path: { id },
    throwOnError: true,
  });
  return normalizeSupportTool(unwrapApiData(data) as SupportToolResponseDto);
};

const createSupportTool = async (
  payload: CreateSupportToolDto,
): Promise<SupportTool> => {
  const { data } = await supportToolsControllerCreate({
    body: toApiCreatePayload(payload),
    throwOnError: true,
  });
  return normalizeSupportTool(unwrapApiData(data) as SupportToolResponseDto);
};

const updateSupportTool = async (
  id: string,
  payload: UpdateSupportToolDto,
): Promise<SupportTool> => {
  const { data } = await supportToolsControllerUpdate({
    path: { id },
    body: toApiUpdatePayload(payload),
    throwOnError: true,
  });
  return normalizeSupportTool(unwrapApiData(data) as SupportToolResponseDto);
};

const deleteSupportTool = async (id: string): Promise<void> => {
  await supportToolsControllerRemove({
    path: { id },
    throwOnError: true,
  });
};

const downloadImportTemplate = async (): Promise<Blob> => {
  const { data } = await supportToolsControllerDownloadImportTemplate({
    throwOnError: true,
  });
  return data as Blob;
};

const importSupportTools = async (
  file: File,
): Promise<ImportSupportToolsResponse> => {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await httpClient.post("/api/support-tools/import", formData);
  return unwrapApiData(data) as ImportSupportToolsResponse;
};

const assignToolToOfficer = async (
  toolId: string,
  officerId: string,
): Promise<SupportTool> => {
  const { data } = await supportToolsControllerAssignEquipmentById({
    path: { id: toolId },
    body: { officerId },
    throwOnError: true,
  });
  return normalizeSupportTool(unwrapApiData(data) as SupportToolResponseDto);
};

const revokeTool = async (toolId: string): Promise<SupportTool> => {
  const { data } = await supportToolsControllerRevokeEquipmentByIdPost({
    path: { id: toolId },
    throwOnError: true,
  });
  return normalizeSupportTool(unwrapApiData(data) as SupportToolResponseDto);
};

const getAvailableTools = async (): Promise<SupportTool[]> =>
  getSupportTools({ status: "READY" });

export const supportToolService = {
  getSupportTools,
  getSupportTool,
  createSupportTool,
  updateSupportTool,
  deleteSupportTool,
  downloadImportTemplate,
  importSupportTools,
  assignToolToOfficer,
  revokeTool,
  getAvailableTools,
};
