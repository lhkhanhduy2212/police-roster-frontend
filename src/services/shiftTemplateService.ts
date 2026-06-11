import {
  shiftTemplatesControllerCreate,
  shiftTemplatesControllerFindAll,
  shiftTemplatesControllerFindOne,
  shiftTemplatesControllerRemove,
  shiftTemplatesControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import { logger } from "@/utils/logger";

export type ShiftTemplateType =
  | "TRAFFIC"
  | "WAREHOUSE"
  | "UNIT_DUTY"
  | "PATROL_ROUTE";

export type TimeSlot = {
  label: string;
  startTime: string;
  endTime: string;
};

export interface ShiftTemplate {
  id: string;
  code: string;
  name: string;
  type: ShiftTemplateType;
  slots: TimeSlot[];
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

const getShiftTemplates = async (
  type?: ShiftTemplateType,
): Promise<ShiftTemplate[]> => {
  try {
    const { data } = await shiftTemplatesControllerFindAll({
      query: type ? { type } : undefined,
      throwOnError: true,
    });
    const responseData = unwrapApiData(data);
    const templates: ShiftTemplate[] = Array.isArray(responseData)
      ? responseData
      : [];
    logger.info("ShiftTemplateService", "Fetched templates", {
      count: templates.length,
      type,
    });
    return templates;
  } catch (error) {
    logger.error("ShiftTemplateService", "Fetch failed", error);
    return [];
  }
};

const getShiftTemplateById = async (id: string): Promise<ShiftTemplate | null> => {
  try {
    const { data } = await shiftTemplatesControllerFindOne({
      path: { id },
      throwOnError: true,
    });
    return unwrapApiData(data) as ShiftTemplate;
  } catch (error) {
    logger.error("ShiftTemplateService", "Fetch by ID failed", { id, error });
    return null;
  }
};

type CreateShiftTemplatePayload = {
  code: string;
  name: string;
  type: ShiftTemplateType;
  slots: TimeSlot[];
  description?: string;
};

const createShiftTemplate = async (
  payload: CreateShiftTemplatePayload,
): Promise<ShiftTemplate> => {
  const { data } = await shiftTemplatesControllerCreate({
    body: payload,
    throwOnError: true,
  });
  return unwrapApiData(data) as ShiftTemplate;
};

type UpdateShiftTemplatePayload = Partial<CreateShiftTemplatePayload>;

const updateShiftTemplate = async (
  id: string,
  payload: UpdateShiftTemplatePayload,
): Promise<ShiftTemplate> => {
  const { data } = await shiftTemplatesControllerUpdate({
    path: { id },
    body: payload,
    throwOnError: true,
  });
  return unwrapApiData(data) as ShiftTemplate;
};

const deleteShiftTemplate = async (id: string): Promise<void> => {
  await shiftTemplatesControllerRemove({
    path: { id },
    throwOnError: true,
  });
};

export const shiftTemplateService = {
  getShiftTemplates,
  getShiftTemplateById,
  createShiftTemplate,
  updateShiftTemplate,
  deleteShiftTemplate,
};
