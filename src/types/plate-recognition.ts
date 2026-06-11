export type PlateRecognitionStatus = "PENDING" | "CONFIRMED" | "REJECTED";

export interface PlateRecognitionOfficerSummary {
  id: string;
  fullName: string;
}

export interface PlateRecognitionTeamSummary {
  id: string;
  code: string;
  name: string;
}

export interface PlateRecognitionRecord {
  id: string;
  imageName: string;
  imagePath: string | null;
  cropImagePath: string | null;
  plateText: string | null;
  plateTextRaw: string | null;
  plateTextReviewed: string | null;
  finalPlateText: string | null;
  confidence: number | null;
  status: PlateRecognitionStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  processedAt: string;
  createdAt: string;
  updatedAt: string;
  uploadedBy: PlateRecognitionOfficerSummary | null;
  reviewedBy: PlateRecognitionOfficerSummary | null;
  uploadedByTeam: PlateRecognitionTeamSummary | null;
  candidateCount: number;
  matchedVehicleId: string | null;
}

export interface PlateRecognitionListResult {
  items: PlateRecognitionRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PlateRecognitionFilter {
  status?: PlateRecognitionStatus;
  plateText?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  uploadedByOfficerId?: string;
  uploadedByTeamId?: string;
}

export type ReviewQueueFilter = Omit<PlateRecognitionFilter, "status">;

export interface ReviewPlatePayload {
  status: "CONFIRMED" | "REJECTED";
  plateTextReviewed?: string;
  reviewNote?: string;
}

export interface BatchUploadItemResult {
  recordId?: string;
  imageName: string;
  success: boolean;
  plateText?: string;
  message?: string;
}

export interface BatchUploadResult {
  total: number;
  success: number;
  failed: number;
  results: BatchUploadItemResult[];
}
