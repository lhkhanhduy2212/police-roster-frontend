import {
  supportToolsControllerAssignEquipmentById,
  supportToolsControllerCreate,
  supportToolsControllerDownloadImportTemplate,
  supportToolsControllerFindAll,
  supportToolsControllerFindOne,
  supportToolsControllerImportSupportTools,
  supportToolsControllerRemove,
  supportToolsControllerRevokeEquipmentByIdPost,
  supportToolsControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import { logger } from "@/utils/logger";
import type {
  SupportTool,
  CreateSupportToolDto,
  UpdateSupportToolDto,
  QuerySupportToolDto,
  ImportSupportToolsResponse,
} from "@/types";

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
  const result: SupportTool[] = Array.isArray(rawTools) ? rawTools : [];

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
  return unwrapApiData(data) as SupportTool;
};

const createSupportTool = async (
  payload: CreateSupportToolDto,
): Promise<SupportTool> => {
  const { data } = await supportToolsControllerCreate({
    body: payload,
    throwOnError: true,
  });
  return unwrapApiData(data) as SupportTool;
};

const updateSupportTool = async (
  id: string,
  payload: UpdateSupportToolDto,
): Promise<SupportTool> => {
  const { data } = await supportToolsControllerUpdate({
    path: { id },
    body: payload,
    throwOnError: true,
  });
  return unwrapApiData(data) as SupportTool;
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

  const { data } = await supportToolsControllerImportSupportTools({
    body: formData,
    throwOnError: true,
  });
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
  return unwrapApiData(data) as SupportTool;
};

const revokeTool = async (toolId: string): Promise<SupportTool> => {
  const { data } = await supportToolsControllerRevokeEquipmentByIdPost({
    path: { id: toolId },
    throwOnError: true,
  });
  return unwrapApiData(data) as SupportTool;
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
