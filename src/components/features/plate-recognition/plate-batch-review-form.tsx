"use client";

import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PlateRecognitionRecord } from "@/types/plate-recognition";

export type BatchReviewDecision = "CONFIRMED" | "REJECTED";

export type BatchReviewFormValues = {
  decision: BatchReviewDecision;
  plateTextReviewed: string;
  reviewNote: string;
};

export type PlateBatchReviewFormRef = {
  getValues: () => BatchReviewFormValues;
};

type PlateBatchReviewFormProps = {
  record: PlateRecognitionRecord | null;
  disabled?: boolean;
};

const defaultPlateText = (record: PlateRecognitionRecord | null) =>
  record?.finalPlateText ??
  record?.plateText ??
  record?.plateTextRaw ??
  "";

export const PlateBatchReviewForm = forwardRef<
  PlateBatchReviewFormRef,
  PlateBatchReviewFormProps
>(function PlateBatchReviewForm({ record, disabled = false }, ref) {
  const [decision, setDecision] = useState<BatchReviewDecision>("CONFIRMED");
  const [plateTextReviewed, setPlateTextReviewed] = useState("");
  const [reviewNote, setReviewNote] = useState("");

  useEffect(() => {
    if (!record) {
      return;
    }
    setDecision("CONFIRMED");
    setPlateTextReviewed(defaultPlateText(record));
    setReviewNote("");
  }, [record]);

  useImperativeHandle(ref, () => ({
    getValues: () => ({
      decision,
      plateTextReviewed,
      reviewNote,
    }),
  }));

  if (!record) {
    return null;
  }

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Quyết định</label>
        <Select
          value={decision}
          disabled={disabled}
          onValueChange={(value) => setDecision(value as BatchReviewDecision)}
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
            disabled={disabled}
            onChange={(event) => setPlateTextReviewed(event.target.value)}
            placeholder="Nhập biển số chính xác"
          />
        </div>
      ) : null}

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Ghi chú</label>
        <Input
          value={reviewNote}
          disabled={disabled}
          onChange={(event) => setReviewNote(event.target.value)}
          placeholder="Lý do từ chối hoặc ghi chú bổ sung"
        />
      </div>
    </div>
  );
});
