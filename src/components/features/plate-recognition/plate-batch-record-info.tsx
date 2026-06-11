"use client";

import type { PlateRecognitionRecord } from "@/types/plate-recognition";
import { PlateRecognitionStatusBadge } from "./plate-recognition-status-badge";
import { formatDateTime } from "@/utils/date";

type PlateBatchRecordInfoProps = {
  record: PlateRecognitionRecord | null;
};

const formatConfidence = (value: number | null): string => {
  if (value == null) {
    return "—";
  }
  const percent = value > 1 ? Math.round(value) : Math.round(value * 100);
  return `${percent}%`;
};

export function PlateBatchRecordInfo({ record }: PlateBatchRecordInfoProps) {
  if (!record) {
    return null;
  }

  const aiText =
    record.plateText ?? record.plateTextRaw ?? record.finalPlateText ?? "—";

  return (
    <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-2">
      <p>
        <span className="font-medium text-slate-900">Tên file:</span>{" "}
        {record.imageName}
      </p>
      <p>
        <span className="font-medium text-slate-900">AI đọc được:</span>{" "}
        {aiText}
      </p>
      <p>
        <span className="font-medium text-slate-900">Độ tin cậy:</span>{" "}
        {formatConfidence(record.confidence)}
      </p>
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-slate-900">Trạng thái:</span>
        <PlateRecognitionStatusBadge status={record.status} />
      </p>
      <p>
        <span className="font-medium text-slate-900">CBCS upload:</span>{" "}
        {record.uploadedBy?.fullName ?? "—"}
      </p>
      <p>
        <span className="font-medium text-slate-900">Thời gian:</span>{" "}
        {formatDateTime(record.processedAt)}
      </p>
    </div>
  );
}
