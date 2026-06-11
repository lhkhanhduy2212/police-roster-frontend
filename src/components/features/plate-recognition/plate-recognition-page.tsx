"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Play, Upload } from "lucide-react";
import { buildPlateBatchReviewHref } from "./plate-batch-review-page";
import {
  PlateRecognitionFilters,
  type PlateRecognitionFilterState,
} from "./plate-recognition-filters";
import { PlateRecognitionOverview } from "./plate-recognition-overview";
import { PlateReviewQueue } from "./plate-review-queue";
import { PlateUploadDialog } from "./plate-upload-dialog";
import { useExportOcrDataset, useReviewQueue } from "@/hooks/usePlateRecognition";
import type { PlateRecognitionFilter } from "@/types/plate-recognition";
import { Button } from "@/components/ui/button";
import { showApiError, showToast } from "@/utils/toast";

type TabType = "overview" | "review";

const today = () => new Date().toISOString().slice(0, 10);

const defaultFilterState = (): PlateRecognitionFilterState => ({
  from: today(),
  to: today(),
});

export function PlateRecognitionPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [filterState, setFilterState] =
    useState<PlateRecognitionFilterState>(defaultFilterState);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [uploadOpen, setUploadOpen] = useState(false);
  const exportMutation = useExportOcrDataset();

  const listFilter: PlateRecognitionFilter = useMemo(
    () => ({
      ...filterState,
      page,
      limit,
    }),
    [filterState, page, limit],
  );

  const reviewFilter = useMemo(
    () => ({
      from: filterState.from,
      to: filterState.to,
      plateText: filterState.plateText,
      uploadedByTeamId: filterState.uploadedByTeamId,
      page,
      limit,
    }),
    [filterState, page, limit],
  );

  const { count: pendingCount } = useReviewQueue({
    from: filterState.from,
    to: filterState.to,
    plateText: filterState.plateText,
    uploadedByTeamId: filterState.uploadedByTeamId,
    page: 1,
    limit: 1,
  });

  const handleExportDataset = async () => {
    try {
      const blob = await exportMutation.mutateAsync({
        status: "CONFIRMED",
        from: filterState.from,
        to: filterState.to,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ocr-dataset-${filterState.from ?? "all"}-${filterState.to ?? "all"}.zip`;
      link.click();
      URL.revokeObjectURL(url);
      showToast.success("Đã tải bộ dữ liệu OCR.");
    } catch (error) {
      showApiError(error);
    }
  };

  const handleFilterChange = (next: PlateRecognitionFilterState) => {
    setFilterState(next);
    setPage(1);
  };

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage);
    setLimit(nextPageSize);
  };

  const batchReviewHref = useMemo(
    () =>
      buildPlateBatchReviewHref({
        from: filterState.from,
        to: filterState.to,
        plateText: filterState.plateText,
        uploadedByTeamId: filterState.uploadedByTeamId,
      }),
    [filterState],
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold uppercase text-slate-900 sm:text-2xl">
          Nhận diện biển số
        </h1>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button
            type="button"
            size="sm"
            className="flex-1 sm:flex-none"
            onClick={() => router.push(batchReviewHref)}
          >
            <Play className="mr-2 h-4 w-4" />
            Bắt đầu duyệt
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1 sm:flex-none"
            onClick={() => setUploadOpen(true)}
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload ảnh
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1 sm:flex-none"
            onClick={handleExportDataset}
            disabled={exportMutation.isPending}
          >
            <Download className="mr-2 h-4 w-4" />
            {exportMutation.isPending ? "Đang xuất..." : "Export OCR"}
          </Button>
        </div>
      </div>

      <PlateRecognitionFilters
        value={filterState}
        onChange={handleFilterChange}
        showStatus={activeTab === "overview"}
        onReset={() => {
          setFilterState(defaultFilterState());
          setPage(1);
        }}
      />

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 sm:gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`whitespace-nowrap px-4 py-3 text-sm font-semibold uppercase tracking-wide transition-colors sm:px-6 ${
            activeTab === "overview"
              ? "border-b-2 border-blue-900 text-blue-900"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Tổng quan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("review")}
          className={`whitespace-nowrap px-4 py-3 text-sm font-semibold uppercase tracking-wide transition-colors sm:px-6 ${
            activeTab === "review"
              ? "border-b-2 border-blue-900 text-blue-900"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Review Queue ({pendingCount})
        </button>
      </div>

      <div className="mt-2">
        {activeTab === "overview" ? (
          <PlateRecognitionOverview
            filter={listFilter}
            onPageChange={handlePageChange}
          />
        ) : (
          <PlateReviewQueue
            filter={reviewFilter}
            onPageChange={handlePageChange}
          />
        )}
      </div>

      <PlateUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
      />
    </section>
  );
}
