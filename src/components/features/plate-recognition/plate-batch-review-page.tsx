"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useBatchReview,
  usePlateRecognitionDetail,
} from "@/hooks/usePlateRecognition";
import {
  PlateBatchHeader,
  formatBatchName,
} from "./plate-batch-header";
import { PlateBatchImagePanel } from "./plate-batch-image-panel";
import { PlateBatchRecordInfo } from "./plate-batch-record-info";
import {
  PlateBatchReviewForm,
  type PlateBatchReviewFormRef,
} from "./plate-batch-review-form";
import { PlateBatchNav } from "./plate-batch-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { showApiError, showToast } from "@/utils/toast";
import type { ReviewQueueFilter } from "@/types/plate-recognition";

const parseFilterFromSearchParams = (
  searchParams: URLSearchParams,
): ReviewQueueFilter => ({
  from: searchParams.get("from") ?? undefined,
  to: searchParams.get("to") ?? undefined,
  plateText: searchParams.get("plateText") ?? undefined,
  uploadedByTeamId: searchParams.get("uploadedByTeamId") ?? undefined,
});

export function buildPlateBatchReviewHref(filter: ReviewQueueFilter): string {
  const params = new URLSearchParams();
  if (filter.from) {
    params.set("from", filter.from);
  }
  if (filter.to) {
    params.set("to", filter.to);
  }
  if (filter.plateText) {
    params.set("plateText", filter.plateText);
  }
  if (filter.uploadedByTeamId) {
    params.set("uploadedByTeamId", filter.uploadedByTeamId);
  }
  const query = params.toString();
  return `/dashboard/plate-recognition/review${query ? `?${query}` : ""}`;
}

const isTypingElement = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }

  if (target.isContentEditable) {
    return true;
  }

  if (target.closest('[role="combobox"], [role="listbox"]')) {
    return true;
  }

  return false;
};

const isInteractiveElement = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  if (tag === "BUTTON" || tag === "A") {
    return true;
  }

  return isTypingElement(target);
};

export function PlateBatchReviewPage() {
  const searchParams = useSearchParams();
  const formRef = useRef<PlateBatchReviewFormRef>(null);
  const filter = parseFilterFromSearchParams(searchParams);
  const batchName = formatBatchName(filter.from ?? filter.to);

  const batch = useBatchReview({ filter });
  const { record: detailRecord } = usePlateRecognitionDetail(
    batch.currentRecord?.id ?? "",
  );
  const displayRecord = detailRecord ?? batch.currentRecord;

  const isReviewActive =
    !batch.loading &&
    !batch.error &&
    batch.total > 0 &&
    !batch.isComplete;

  const handleSave = useCallback(async () => {
    if (batch.isSaving) {
      return;
    }

    const values = formRef.current?.getValues();
    if (!values) {
      return;
    }

    try {
      await batch.save({
        status: values.decision,
        plateTextReviewed:
          values.decision === "CONFIRMED" && values.plateTextReviewed.trim()
            ? values.plateTextReviewed.trim()
            : undefined,
        reviewNote: values.reviewNote.trim() || undefined,
      });
      showToast.success("Đã lưu và chuyển sang ảnh tiếp theo.");
    } catch (error) {
      showApiError(error);
    }
  }, [batch.isSaving, batch.save]);

  useEffect(() => {
    if (!isReviewActive || batch.isSaving) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (batch.isSaving) {
        return;
      }

      if (event.key === "ArrowLeft" && !isInteractiveElement(event.target)) {
        event.preventDefault();
        if (batch.canGoPrev) {
          batch.goPrev();
        }
        return;
      }

      if (
        (event.key === "ArrowRight" || event.key === " ") &&
        !isInteractiveElement(event.target)
      ) {
        event.preventDefault();
        if (batch.canGoNext) {
          batch.skip();
        }
        return;
      }

      if (event.key === "Enter") {
        const target = event.target;
        if (target instanceof HTMLElement && target.tagName === "TEXTAREA") {
          return;
        }
        if (isInteractiveElement(target) && !(target instanceof HTMLInputElement)) {
          return;
        }

        event.preventDefault();
        void handleSave();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    batch.canGoNext,
    batch.canGoPrev,
    batch.goPrev,
    batch.isSaving,
    batch.skip,
    handleSave,
    isReviewActive,
  ]);

  if (batch.loading) {
    return (
      <section className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </section>
    );
  }

  if (batch.error) {
    return (
      <section className="space-y-4">
        <p className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {batch.error}
        </p>
        <Link
          href="/dashboard/plate-recognition"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
        >
          ← Quay lại danh sách
        </Link>
      </section>
    );
  }

  if (batch.total === 0) {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-semibold uppercase text-slate-900 sm:text-2xl">
          Xử lý batch — {batchName}
        </h1>
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
          Không có case chờ xử lý trong khoảng thời gian đã chọn.
        </p>
        <Link
          href="/dashboard/plate-recognition"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
        >
          ← Quay lại danh sách
        </Link>
      </section>
    );
  }

  if (batch.isComplete) {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-semibold uppercase text-slate-900 sm:text-2xl">
          Hoàn tất batch
        </h1>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="text-lg font-semibold text-emerald-900">
            Đã xử lý xong batch {batchName}
          </p>
          <p className="mt-2 text-sm text-emerald-800">
            {batch.total} ảnh đã được duyệt trong phiên này.
          </p>
        </div>
        <Link
          href="/dashboard/plate-recognition"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
        >
          ← Quay lại danh sách
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold uppercase text-slate-900 sm:text-2xl">
          Xử lý nhận diện biển số
        </h1>
        <Link
          href="/dashboard/plate-recognition"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
        >
          ← Quay lại danh sách
        </Link>
      </div>

      <PlateBatchHeader
        batchName={batchName}
        position={batch.position}
        total={batch.total}
        isLoadingMore={batch.isLoadingMore}
        isSaving={batch.isSaving}
      />

      <PlateBatchImagePanel record={displayRecord} />
      <PlateBatchRecordInfo record={displayRecord} />

      <PlateBatchReviewForm
        ref={formRef}
        record={displayRecord}
        disabled={batch.isSaving}
      />

      <PlateBatchNav
        canGoPrev={batch.canGoPrev}
        canGoNext={batch.canGoNext}
        isSaving={batch.isSaving}
        onPrev={batch.goPrev}
        onSkip={batch.skip}
        onSave={() => void handleSave()}
      />
    </section>
  );
}
