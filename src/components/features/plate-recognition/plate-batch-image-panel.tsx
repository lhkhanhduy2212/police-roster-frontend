"use client";

import type { PlateRecognitionRecord } from "@/types/plate-recognition";
import { PlateRecognitionImage } from "./plate-recognition-image";

type PlateBatchImagePanelProps = {
  record: PlateRecognitionRecord | null;
};

export function PlateBatchImagePanel({ record }: PlateBatchImagePanelProps) {
  if (!record) {
    return (
      <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
        Không có ảnh để hiển thị
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <PlateRecognitionImage
        path={record.imagePath}
        alt={record.imageName}
        label="Ảnh gốc"
        className="min-h-[220px]"
      />
      <PlateRecognitionImage
        path={record.cropImagePath}
        alt={`Crop ${record.imageName}`}
        label="Vùng biển số"
        className="min-h-[220px]"
      />
    </div>
  );
}
