import {
  plateRecognitionControllerExportOcrDataset,
  plateRecognitionControllerFindAll,
  plateRecognitionControllerFindOne,
  plateRecognitionControllerReview,
} from "@/lib/api-gen/sdk.gen";
import { httpClient } from "@/services/httpClient";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type {
  PlateRecognitionResponseDto,
  PlateRecognitionListResponseDto,
  BatchUploadResponseDto,
  ReviewPlateRecognitionDto,
} from "@/lib/api-gen/types.gen";
import type {
  BatchUploadResult,
  PlateRecognitionFilter,
  PlateRecognitionListResult,
  PlateRecognitionRecord,
  ReviewPlatePayload,
  ReviewQueueFilter,
} from "@/types/plate-recognition";
import { logger } from "@/utils/logger";

const asString = (value: unknown): string | null => {
  if (value == null) {
    return null;
  }
  if (typeof value === "string") {
    return value;
  }
  return String(value);
};

const asNumber = (value: unknown): number | null => {
  if (value == null) {
    return null;
  }
  if (typeof value === "number" && !Number.isNaN(value)) {
    return value;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const normalizeRecord = (
  dto: PlateRecognitionResponseDto,
): PlateRecognitionRecord => ({
  id: dto.id,
  imageName: dto.imageName,
  imagePath: dto.imagePath ?? null,
  cropImagePath: dto.cropImagePath ?? null,
  plateText: asString(dto.plateText),
  plateTextRaw: asString(dto.plateTextRaw),
  plateTextReviewed: asString(dto.plateTextReviewed),
  finalPlateText: asString(dto.finalPlateText),
  confidence: asNumber(dto.confidence),
  status: dto.status,
  reviewNote: asString(dto.reviewNote),
  reviewedAt: asString(dto.reviewedAt),
  processedAt: dto.processedAt,
  createdAt: dto.createdAt,
  updatedAt: dto.updatedAt,
  uploadedBy: dto.uploadedBy ?? null,
  reviewedBy: dto.reviewedBy ?? null,
  uploadedByTeam: dto.uploadedByTeam ?? null,
  candidateCount: dto.candidateCount,
  matchedVehicleId: asString(dto.matchedVehicleId),
});

const normalizeList = (
  dto: PlateRecognitionListResponseDto,
): PlateRecognitionListResult => ({
  items: dto.items.map(normalizeRecord),
  total: dto.total,
  page: dto.page,
  limit: dto.limit,
  totalPages: dto.totalPages,
});

const normalizeBatchUpload = (
  dto: BatchUploadResponseDto,
): BatchUploadResult => ({
  total: dto.total,
  success: dto.success,
  failed: dto.failed,
  results: dto.results.map((item) => ({
    recordId: item.recordId,
    imageName: item.imageName,
    success: item.success,
    plateText: item.plateText,
    message: item.message,
  })),
});

const toQuery = (filter?: PlateRecognitionFilter) => ({
  status: filter?.status,
  plateText: filter?.plateText,
  from: filter?.from,
  to: filter?.to,
  page: filter?.page,
  limit: filter?.limit,
  uploadedByOfficerId: filter?.uploadedByOfficerId,
  uploadedByTeamId: filter?.uploadedByTeamId,
});

const getList = async (
  filter?: PlateRecognitionFilter,
): Promise<PlateRecognitionListResult> => {
  try {
    const { data } = await plateRecognitionControllerFindAll({
      query: toQuery(filter),
      throwOnError: true,
    });
    return normalizeList(unwrapApiData(data) as PlateRecognitionListResponseDto);
  } catch (error) {
    logger.error("plateRecognitionService", "GET_LIST_FAILED", error);
    throw error;
  }
};

const getReviewQueue = async (
  filter?: ReviewQueueFilter,
): Promise<PlateRecognitionListResult> =>
  getList({ ...filter, status: "PENDING" });

const getById = async (id: string): Promise<PlateRecognitionRecord> => {
  try {
    const { data } = await plateRecognitionControllerFindOne({
      path: { id },
      throwOnError: true,
    });
    return normalizeRecord(
      unwrapApiData(data) as PlateRecognitionResponseDto,
    );
  } catch (error) {
    logger.error("plateRecognitionService", "GET_BY_ID_FAILED", error);
    throw error;
  }
};

const review = async (
  id: string,
  payload: ReviewPlatePayload,
): Promise<PlateRecognitionRecord> => {
  try {
    const body: ReviewPlateRecognitionDto = {
      status: payload.status,
      plateTextReviewed: payload.plateTextReviewed,
      reviewNote: payload.reviewNote,
    };
    const { data } = await plateRecognitionControllerReview({
      path: { id },
      body,
      throwOnError: true,
    });
    return normalizeRecord(
      unwrapApiData(data) as PlateRecognitionResponseDto,
    );
  } catch (error) {
    logger.error("plateRecognitionService", "REVIEW_FAILED", error);
    throw error;
  }
};

const uploadImage = async (file: File): Promise<void> => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    await httpClient.post("/api/plate-recognition/upload", formData);
  } catch (error) {
    logger.error("plateRecognitionService", "UPLOAD_IMAGE_FAILED", error);
    throw error;
  }
};

const uploadBatch = async (files: File[]): Promise<BatchUploadResult> => {
  try {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const { data } = await httpClient.post(
      "/api/plate-recognition/upload-batch",
      formData,
    );
    return normalizeBatchUpload(
      unwrapApiData(data) as BatchUploadResponseDto,
    );
  } catch (error) {
    logger.error("plateRecognitionService", "UPLOAD_BATCH_FAILED", error);
    throw error;
  }
};

const exportOcrDataset = async (
  filter?: Pick<PlateRecognitionFilter, "status" | "from" | "to">,
): Promise<Blob> => {
  try {
    const { data } = await plateRecognitionControllerExportOcrDataset({
      query: {
        status: filter?.status ?? "CONFIRMED",
        from: filter?.from,
        to: filter?.to,
      },
      throwOnError: true,
    });
    return data as Blob;
  } catch (error) {
    logger.error("plateRecognitionService", "EXPORT_DATASET_FAILED", error);
    throw error;
  }
};

export const plateRecognitionService = {
  getList,
  getReviewQueue,
  getById,
  review,
  uploadImage,
  uploadBatch,
  exportOcrDataset,
};
