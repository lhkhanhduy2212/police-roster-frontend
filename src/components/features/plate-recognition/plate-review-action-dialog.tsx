"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useReviewPlateRecognition } from "@/hooks/usePlateRecognition";
import type { PlateRecognitionRecord } from "@/types/plate-recognition";
import { showApiError, showToast } from "@/utils/toast";
import { formatDateTime } from "@/utils/date";
import { PlateRecognitionImage } from "./plate-recognition-image";

type ReviewDecision = "CONFIRMED" | "REJECTED";

type PlateReviewActionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: PlateRecognitionRecord | null;
  onSuccess?: () => void;
};

export function PlateReviewActionDialog({
  open,
  onOpenChange,
  record,
  onSuccess,
}: PlateReviewActionDialogProps) {
  const reviewMutation = useReviewPlateRecognition();
  const [decision, setDecision] = useState<ReviewDecision>("CONFIRMED");
  const [plateTextReviewed, setPlateTextReviewed] = useState("");
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    if (!record) {
      return;
    }
    setDecision("CONFIRMED");
    setPlateTextReviewed(
      record.finalPlateText ?? record.plateText ?? record.plateTextRaw ?? "",
    );
    setReviewNote("");
  }, [record]);

  const handleSubmit = async () => {
    if (!record) {
      return;
    }

    try {
      await reviewMutation.mutateAsync({
        id: record.id,
        payload: {
          status: decision,
          plateTextReviewed:
            decision === "CONFIRMED" && plateTextReviewed.trim()
              ? plateTextReviewed.trim()
              : undefined,
          reviewNote: reviewNote.trim() || undefined,
        },
      });
      showToast.success(
        decision === "CONFIRMED"
          ? "Đã xác nhận kết quả nhận diện."
          : "Đã từ chối kết quả nhận diện.",
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      showApiError(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-6">
        <DialogHeader>
          <DialogTitle>Xử lý nhận diện biển số</DialogTitle>
        </DialogHeader>

        {record ? (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <PlateRecognitionImage
                path={record.imagePath}
                alt={record.imageName}
                label="Ảnh gốc"
              />
              {record.cropImagePath ? (
                <PlateRecognitionImage
                  path={record.cropImagePath}
                  alt={`Crop ${record.imageName}`}
                  label="Vùng biển số"
                />
              ) : null}
            </div>

            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              <p>
                <span className="font-medium">Tên file:</span> {record.imageName}
              </p>
              <p>
                <span className="font-medium">AI đọc được:</span>{" "}
                {record.plateText ?? record.plateTextRaw ?? "—"}
              </p>
              <p>
                <span className="font-medium">CBCS upload:</span>{" "}
                {record.uploadedBy?.fullName ?? "—"}
              </p>
              <p>
                <span className="font-medium">Thời gian:</span>{" "}
                {formatDateTime(record.processedAt)}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Quyết định
              </label>
              <Select
                value={decision}
                onValueChange={(value) =>
                  setDecision(value as ReviewDecision)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CONFIRMED">Xác nhận</SelectItem>
                  <SelectItem value="REJECTED">Từ chối</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {decision === "CONFIRMED" ? (
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Biển số (sửa nếu cần)
                </label>
                <Input
                  value={plateTextReviewed}
                  onChange={(event) => setPlateTextReviewed(event.target.value)}
                  placeholder="Nhập biển số chính xác"
                />
              </div>
            ) : null}

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Ghi chú
              </label>
              <Input
                value={reviewNote}
                onChange={(event) => setReviewNote(event.target.value)}
                placeholder="Lý do từ chối hoặc ghi chú bổ sung"
              />
            </div>
          </div>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!record || reviewMutation.isPending}
          >
            {reviewMutation.isPending ? "Đang xử lý..." : "Xác nhận"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
